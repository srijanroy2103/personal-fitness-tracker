import { describe, expect, it } from 'vitest';
import { PROGRAM_DATA } from '../../data/programData';
import { createEmptyDailyLog, createEmptyMeasurement } from '../../db/database';
import { parseAndValidateBackupJson } from '../../services/exportImport';
import type { DailyLogEntry, MeasurementEntry } from '../../types/program';
import {
  addCalendarDays,
  computeDashboardMetrics,
  computeMeasurementProgress,
  computeStreaks,
  computeWeeklySummaries,
  generateProgramCalendar,
  getProgramStatusToday,
  getWeekSpotHiitUsage,
} from '../calculations';

describe('Program Seed Fidelity', () => {
  it('contains exact workbook entity counts without truncation', () => {
    expect(PROGRAM_DATA.goals).toHaveLength(6);
    expect(PROGRAM_DATA.generalRules).toHaveLength(8);
    expect(PROGRAM_DATA.weeklySplit).toHaveLength(7);
    expect(PROGRAM_DATA.strengthTemplates.monday).toHaveLength(7);
    expect(PROGRAM_DATA.strengthTemplates.wednesday).toHaveLength(8);
    expect(PROGRAM_DATA.strengthTemplates.friday).toHaveLength(8);
    expect(PROGRAM_DATA.strengthTemplates.coreBank).toHaveLength(4);
    expect(PROGRAM_DATA.runningPlan).toHaveLength(14);
    expect(PROGRAM_DATA.runningSafetyTips).toHaveLength(5);
    expect(PROGRAM_DATA.exerciseLibrary).toHaveLength(27);
    expect(PROGRAM_DATA.measurementCheckpoints).toHaveLength(8);
    expect(PROGRAM_DATA.howToMeasure).toHaveLength(6);
    expect(PROGRAM_DATA.profile.defaultStartDate).toBe('2026-08-04');
  });

  it('locks Jump Squat in Phase 1-2 and unlocks in Phase 3-4', () => {
    const jumpSquat = PROGRAM_DATA.strengthTemplates.friday.find((e) =>
      e.id.includes('jump-squat')
    );
    expect(jumpSquat).toBeDefined();
    expect(jumpSquat!.phases[1].isSkipped).toBe(true);
    expect(jumpSquat!.phases[2].isSkipped).toBe(true);
    expect(jumpSquat!.phases[3].isSkipped).toBe(false);
    expect(jumpSquat!.phases[3].sets).toBe(3);
    expect(jumpSquat!.phases[4].isSkipped).toBe(false);
    expect(jumpSquat!.phases[4].sets).toBe(4);
  });
});

describe('98-Day Calendar & Start Date Recalculation', () => {
  it('generates 98 days with exact month, week, and phase boundaries', () => {
    const cal = generateProgramCalendar('2026-08-04');
    expect(cal).toHaveLength(98);

    expect(cal[0].day).toBe(1);
    expect(cal[0].date).toBe('2026-08-04');
    expect(cal[0].weekday).toBe('Tuesday');
    expect(cal[0].workoutType).toBe('Running - Intervals');
    expect(cal[0].phase).toBe(1);

    // Phase 1 -> Phase 2 boundary: Day 21 (Wk 3) -> Day 22 (Wk 4)
    expect(cal[20].week).toBe(3);
    expect(cal[20].phase).toBe(1);
    expect(cal[21].week).toBe(4);
    expect(cal[21].phase).toBe(2);

    // Phase 2 -> Phase 3 boundary: Day 42 (Wk 6) -> Day 43 (Wk 7)
    expect(cal[41].week).toBe(6);
    expect(cal[41].phase).toBe(2);
    expect(cal[42].week).toBe(7);
    expect(cal[42].phase).toBe(3);

    // Phase 3 -> Phase 4 boundary: Day 70 (Wk 10) -> Day 71 (Wk 11)
    expect(cal[69].week).toBe(10);
    expect(cal[69].phase).toBe(3);
    expect(cal[70].week).toBe(11);
    expect(cal[70].phase).toBe(4);

    // Month boundary: Day 30 -> Month 1, Day 31 -> Month 2, Day 98 -> Month 4
    expect(cal[29].month).toBe(1);
    expect(cal[30].month).toBe(2);
    expect(cal[97].day).toBe(98);
    expect(cal[97].date).toBe('2026-11-09');
    expect(cal[97].weekday).toBe('Monday');
    expect(cal[97].month).toBe(4);
    expect(cal[97].week).toBe(14);
    expect(cal[97].phase).toBe(4);
  });

  it('handles leap year calendar boundaries accurately', () => {
    const cal = generateProgramCalendar('2024-02-27');
    expect(cal[0].date).toBe('2024-02-27');
    expect(cal[1].date).toBe('2024-02-28');
    expect(cal[2].date).toBe('2024-02-29');
    expect(cal[3].date).toBe('2024-03-01');
    expect(addCalendarDays('2024-02-27', 98)).toBe('2024-06-04');
  });

  it('computes upcoming, active, and complete program day status accurately', () => {
    const upcoming = getProgramStatusToday('2026-08-04', '2026-08-01');
    expect(upcoming.state).toBe('upcoming');
    expect(upcoming.label).toBe('Starts in 3 days');
    expect(upcoming.phaseLabel).toBe('-');

    const dayOne = getProgramStatusToday('2026-08-04', '2026-08-04');
    expect(dayOne.state).toBe('active');
    expect(dayOne.programDay).toBe(1);
    expect(dayOne.label).toBe('Day 1 of 98');
    expect(dayOne.phaseLabel).toBe('Phase 1 - Foundation');

    const day98 = getProgramStatusToday('2026-08-04', '2026-11-09');
    expect(day98.state).toBe('active');
    expect(day98.programDay).toBe(98);
    expect(day98.label).toBe('Day 98 of 98');

    const complete = getProgramStatusToday('2026-08-04', '2026-11-10');
    expect(complete.state).toBe('complete');
    expect(complete.label).toBe('Program Complete (98/98)');
  });

  it('recalculates all 8 measurement checkpoint dates from Start Date', () => {
    const map = new Map<string, MeasurementEntry>();
    const res = computeMeasurementProgress('2026-01-01', map);
    expect(res.checkpoints).toHaveLength(8);
    expect(res.checkpoints[0].date).toBe('2026-01-01');
    expect(res.checkpoints[1].date).toBe('2026-01-15');
    expect(res.checkpoints[7].date).toBe('2026-04-09');
  });
});

describe('Adherence, Sparse Averages & Smart Deltas', () => {
  it('computes Yes=1, Partial=0.5, No=0 adherence and ignores unlogged sleep/weight days', () => {
    const cal = generateProgramCalendar('2026-08-04');
    const logs = new Map<number, DailyLogEntry>();

    // Week 1: 2 Yes, 1 Partial, 1 No, 3 unlogged => 2.5 / 6 = 41.666...%
    logs.set(1, {
      ...createEmptyDailyLog(1),
      completed: 'Yes',
      runDistKm: 2.0,
      sleepHrs: 8.0,
      weightKg: 87.0,
    });
    logs.set(2, {
      ...createEmptyDailyLog(2),
      completed: 'Yes',
      sleepHrs: 7.0,
    });
    logs.set(3, {
      ...createEmptyDailyLog(3),
      completed: 'Partial',
      runDistKm: 1.5,
      weightKg: 86.4,
    });
    logs.set(4, {
      ...createEmptyDailyLog(4),
      completed: 'No',
    });

    // Skip Week 2 completely, log Week 3 weight to test gap-aware weekly delta
    logs.set(15, {
      ...createEmptyDailyLog(15),
      completed: 'Yes',
      weightKg: 85.2,
    });

    const { weeks, overall } = computeWeeklySummaries(cal, logs);

    expect(weeks[0].workoutsDone).toBe(2.5);
    expect(weeks[0].adherencePct).toBeCloseTo((2.5 / 6) * 100, 4);
    expect(weeks[0].totalRunDistKm).toBe(3.5);
    // Average sleep of 8.0 and 7.0 must be 7.5 (not dragged down by 5 unlogged zeros)
    expect(weeks[0].avgSleepHrs).toBe(7.5);
    expect(weeks[0].avgWeightKg).toBe(86.7);
    expect(weeks[0].weightChangeKg).toBeNull();

    // Unlogged Week 2 must return null for sleep/weight
    expect(weeks[1].avgSleepHrs).toBeNull();
    expect(weeks[1].avgWeightKg).toBeNull();

    // Week 3 weight change compares 85.2 against Week 1 (86.7) => -1.5
    expect(weeks[2].avgWeightKg).toBe(85.2);
    expect(weeks[2].weightChangeKg).toBe(-1.5);

    // Overall workouts done: 2.5 + 1 = 3.5 / 84
    expect(overall.totalWorkoutsDone).toBe(3.5);
    expect(overall.overallAdherencePct).toBeCloseTo((3.5 / 84) * 100, 4);
    expect(overall.avgSleepHrs).toBe(7.5);
    expect(overall.overallWeightChangeKg).toBe(-1.5);
  });

  it('computes measurement deltas from Day 0 Baseline to latest logged checkpoint (not empty Day 98)', () => {
    const map = new Map<string, MeasurementEntry>();
    map.set('day-0', {
      ...createEmptyMeasurement('day-0', 0),
      weightKg: 87.0,
      waistCm: 96.0,
    });
    map.set('day-28', {
      ...createEmptyMeasurement('day-28', 28),
      weightKg: 84.5,
      waistCm: 92.5,
    });
    // day-98 remains null

    const progress = computeMeasurementProgress('2026-08-04', map);
    expect(progress.latestCheckpointLabel).toBe('Day 28 (End Wk 4)');
    expect(progress.deltasFromBaseline.weightKg).toBe(-2.5);
    expect(progress.deltasFromBaseline.waistCm).toBe(-3.5);
    expect(progress.deltasFromBaseline.chestCm).toBeNull();
  });

  it('computes active streaks cleanly across Sunday rest days', () => {
    const cal = generateProgramCalendar('2026-08-04'); // Day 1=Tue..Day 6=Sun(rest)..Day 7=Mon
    const logs = new Map<number, DailyLogEntry>();
    for (const d of [1, 2, 3, 4, 5, 7]) {
      logs.set(d, { ...createEmptyDailyLog(d), completed: 'Yes' });
    }
    const { currentStreak, bestStreak } = computeStreaks(cal, logs);
    expect(currentStreak).toBe(6);
    expect(bestStreak).toBe(6);
  });
});

describe('Spot-Running HIIT Weekly Cap & Backup Validation', () => {
  it('flags weekly Spot-HIIT cap and blocks Saturday Long Run substitution', () => {
    const cal = generateProgramCalendar('2026-08-04'); // Day 1=Tue, Day 3=Thu, Day 5=Sat
    const logs = new Map<number, DailyLogEntry>();
    logs.set(1, { ...createEmptyDailyLog(1), spotHiitUsed: true });

    const tue = getWeekSpotHiitUsage(cal, logs, 1);
    expect(tue.exceedsWeeklyCap).toBe(false);
    expect(tue.isSaturdayLongRun).toBe(false);

    const thu = getWeekSpotHiitUsage(cal, logs, 3);
    expect(thu.exceedsWeeklyCap).toBe(true);
    expect(thu.usedDaysInWeek).toEqual([1]);

    const sat = getWeekSpotHiitUsage(cal, logs, 5);
    expect(sat.isSaturdayLongRun).toBe(true);
  });

  it('computes Dashboard metrics including Wednesday chest adherence and longest run', () => {
    const cal = generateProgramCalendar('2026-08-04');
    const logs = new Map<number, DailyLogEntry>();
    logs.set(2, { ...createEmptyDailyLog(2), completed: 'Yes' }); // First Wednesday
    logs.set(5, { ...createEmptyDailyLog(5), completed: 'Yes', runDistKm: 4.5 });

    const metrics = computeDashboardMetrics({
      startDate: '2026-08-04',
      startingWeightSetting: 87,
      calendar: cal,
      logsByDay: logs,
      measurementsMap: new Map(),
      todayIso: '2026-08-10',
    });

    expect(metrics.longestRunKm).toBe(4.5);
    expect(metrics.wednesdayCompletedCount).toBe(1);
    expect(metrics.wednesdayTotalCount).toBe(14);
    expect(metrics.programStatus.label).toBe('Day 7 of 98');
  });

  it('validates JSON backups strictly and rejects malformed payloads', () => {
    expect(() => parseAndValidateBackupJson('not json')).toThrow();
    expect(() => parseAndValidateBackupJson(JSON.stringify({ app: 'other' }))).toThrow();

    const valid = JSON.stringify({
      schemaVersion: 1,
      app: 'personal-fitness-tracker',
      exportedAt: '2026-08-04T00:00:00.000Z',
      settings: {
        id: 'default',
        startDate: '2026-08-04',
        startingWeightKg: 87,
        targetWeightKg: 78,
        dailyWaterGoalL: 3,
        sleepGoalHrs: 7.5,
        preferredTime: 'morning',
        theme: 'dark',
        updatedAt: '2026-08-04T00:00:00.000Z',
      },
      dailyLogs: [createEmptyDailyLog(1)],
      measurements: [],
      photos: [],
    });

    const parsed = parseAndValidateBackupJson(valid);
    expect(parsed.dailyLogs).toHaveLength(1);
    expect(parsed.settings.startDate).toBe('2026-08-04');
  });
});
