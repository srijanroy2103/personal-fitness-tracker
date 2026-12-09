import { PROGRAM_DATA } from '../data/programData';
import type {
  ComputedCalendarDay,
  DailyLogEntry,
  MeasurementEntry,
  PhaseNumber,
  RunningWeekPlan,
  WeekdayName,
} from '../types/program';

const WEEKDAYS_UTC: WeekdayName[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Parses an ISO date string (YYYY-MM-DD) into a UTC timestamp in milliseconds at midnight.
 */
export function parseIsoToUtcMs(isoDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Invalid ISO date: "${isoDate}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return Date.UTC(year, month, day);
}

/**
 * Adds a whole number of calendar days to an ISO YYYY-MM-DD date string using pure UTC calendar math.
 */
export function addCalendarDays(startDateIso: string, offsetDays: number): string {
  const baseMs = parseIsoToUtcMs(startDateIso);
  const d = new Date(baseMs + offsetDays * 86_400_000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Computes exact whole calendar day difference (targetIso - baseIso).
 */
export function diffCalendarDays(targetIso: string, baseIso: string): number {
  const targetMs = parseIsoToUtcMs(targetIso);
  const baseMs = parseIsoToUtcMs(baseIso);
  return Math.round((targetMs - baseMs) / 86_400_000);
}

/**
 * Returns local wall-clock calendar date as YYYY-MM-DD.
 */
export function getLocalTodayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns the full weekday name for an ISO YYYY-MM-DD date string.
 */
export function getWeekdayName(isoDate: string): WeekdayName {
  const ms = parseIsoToUtcMs(isoDate);
  return WEEKDAYS_UTC[new Date(ms).getUTCDay()];
}

/**
 * Formats an ISO YYYY-MM-DD date for consistent scannable display.
 */
export function formatDisplayDate(
  isoDate: string,
  variant: 'short' | 'medium' | 'withWeekday' = 'medium'
): string {
  const ms = parseIsoToUtcMs(isoDate);
  const d = new Date(ms);
  const dayNum = String(d.getUTCDate()).padStart(2, '0');
  const mon = SHORT_MONTHS[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  const wdShort = WEEKDAYS_UTC[d.getUTCDay()].slice(0, 3);

  if (variant === 'short') {
    return `${dayNum} ${mon}`;
  }
  if (variant === 'withWeekday') {
    return `${dayNum} ${mon} (${wdShort})`;
  }
  return `${dayNum} ${mon} ${year}`;
}

/**
 * Maps a program week (1..14) to its Phase number and exact workbook label.
 */
export function getPhaseForWeek(week: number): {
  phase: PhaseNumber;
  phaseName: string;
  shortLabel: string;
} {
  if (week <= 3) {
    return { phase: 1, phaseName: 'Phase 1 - Foundation', shortLabel: 'P1 Foundation' };
  }
  if (week <= 6) {
    return { phase: 2, phaseName: 'Phase 2 - Build', shortLabel: 'P2 Build' };
  }
  if (week <= 10) {
    return { phase: 3, phaseName: 'Phase 3 - Intensify', shortLabel: 'P3 Intensify' };
  }
  return { phase: 4, phaseName: 'Phase 4 - Peak', shortLabel: 'P4 Peak' };
}

/**
 * Generates the complete 98-day master schedule matching '1. Program Calendar' formulas.
 */
export function generateProgramCalendar(startDate: string): ComputedCalendarDay[] {
  const days: ComputedCalendarDay[] = [];
  for (let day = 1; day <= 98; day++) {
    const date = addCalendarDays(startDate, day - 1);
    const weekday = getWeekdayName(date);
    const month = Math.ceil(day / 30);
    const week = Math.ceil(day / 7);
    const { phase, phaseName } = getPhaseForWeek(week);
    const rule = PROGRAM_DATA.weekdayLookup[weekday];

    days.push({
      day,
      date,
      weekday,
      month,
      week,
      phase,
      phaseName,
      workoutType: rule.workoutType,
      referenceSheet: rule.referenceSheet,
      category: rule.category,
    });
  }
  return days;
}

export interface ProgramStatusToday {
  state: 'upcoming' | 'active' | 'complete';
  daysUntilStart: number;
  programDay: number | null;
  activeViewDay: number;
  currentWeek: number | null;
  currentPhase: PhaseNumber | null;
  label: string;
  phaseLabel: string;
}

/**
 * Computes 'Program Day (today)' and 'Current Phase (today)' matching '9. Dashboard'!C5:C6
 * with enhanced upcoming countdown messaging.
 */
export function getProgramStatusToday(
  startDate: string,
  todayIso: string = getLocalTodayIso()
): ProgramStatusToday {
  const diff = diffCalendarDays(todayIso, startDate);

  if (diff < 0) {
    const daysUntilStart = Math.abs(diff);
    return {
      state: 'upcoming',
      daysUntilStart,
      programDay: null,
      activeViewDay: 1,
      currentWeek: null,
      currentPhase: null,
      label: daysUntilStart === 1 ? 'Starts in 1 day' : `Starts in ${daysUntilStart} days`,
      phaseLabel: '-',
    };
  }

  if (diff > 97) {
    return {
      state: 'complete',
      daysUntilStart: 0,
      programDay: 98,
      activeViewDay: 98,
      currentWeek: 14,
      currentPhase: 4,
      label: 'Program Complete (98/98)',
      phaseLabel: 'Phase 4 - Peak',
    };
  }

  const programDay = diff + 1;
  const week = Math.ceil(programDay / 7);
  const { phase, phaseName } = getPhaseForWeek(week);
  return {
    state: 'active',
    daysUntilStart: 0,
    programDay,
    activeViewDay: programDay,
    currentWeek: week,
    currentPhase: phase,
    label: `Day ${programDay} of 98`,
    phaseLabel: phaseName,
  };
}

export interface WeeklySummaryRow {
  week: number;
  phase: PhaseNumber;
  phaseName: string;
  startDate: string;
  endDate: string;
  workoutsDone: number;
  yesCount: number;
  partialCount: number;
  noCount: number;
  loggedCount: number;
  adherencePct: number;
  totalRunDistKm: number;
  targetRunKm: number;
  avgSleepHrs: number | null;
  avgWeightKg: number | null;
  weightChangeKg: number | null;
  days: ComputedCalendarDay[];
}

export interface OverallSummaryStats {
  totalWorkoutsDone: number;
  overallAdherencePct: number;
  totalRunDistKm: number;
  totalPlannedRunKm: number;
  avgSleepHrs: number | null;
  overallWeightChangeKg: number | null;
  daysLoggedCount: number;
}

/**
 * Computes all 14 Weekly Summary rows and overall summary footer.
 * Fixes spreadsheet edge cases:
 * - Unlogged sleep/weight cells are never treated as 0.
 * - Weekly weight delta compares each logged week against the most recent prior logged week.
 */
export function computeWeeklySummaries(
  calendar: ComputedCalendarDay[],
  logsByDay: Map<number, DailyLogEntry>
): { weeks: WeeklySummaryRow[]; overall: OverallSummaryStats } {
  const weeks: WeeklySummaryRow[] = [];
  let prevLoggedWeekWeight: number | null = null;
  let firstLoggedWeekWeight: number | null = null;
  let latestLoggedWeekWeight: number | null = null;

  const allSleepValues: number[] = [];

  for (let week = 1; week <= 14; week++) {
    const startIdx = (week - 1) * 7;
    const weekDays = calendar.slice(startIdx, startIdx + 7);
    const { phase, phaseName } = getPhaseForWeek(week);
    const runPlan: RunningWeekPlan = PROGRAM_DATA.runningPlan[week - 1];

    let yesCount = 0;
    let partialCount = 0;
    let noCount = 0;
    let loggedCount = 0;
    let totalRunDistKm = 0;
    const sleepVals: number[] = [];
    const weightVals: number[] = [];

    for (const calDay of weekDays) {
      const log = logsByDay.get(calDay.day);
      if (!log) continue;

      if (log.completed === 'Yes') {
        yesCount++;
        loggedCount++;
      } else if (log.completed === 'Partial') {
        partialCount++;
        loggedCount++;
      } else if (log.completed === 'No') {
        noCount++;
        loggedCount++;
      }

      if (typeof log.runDistKm === 'number' && !Number.isNaN(log.runDistKm) && log.runDistKm > 0) {
        totalRunDistKm += log.runDistKm;
      }

      if (typeof log.sleepHrs === 'number' && !Number.isNaN(log.sleepHrs) && log.sleepHrs > 0) {
        sleepVals.push(log.sleepHrs);
        allSleepValues.push(log.sleepHrs);
      }

      if (typeof log.weightKg === 'number' && !Number.isNaN(log.weightKg) && log.weightKg > 0) {
        weightVals.push(log.weightKg);
      }
    }

    const workoutsDone = yesCount + partialCount * 0.5;
    const adherencePct = (workoutsDone / 6) * 100;
    const avgSleepHrs =
      sleepVals.length > 0
        ? sleepVals.reduce((acc, v) => acc + v, 0) / sleepVals.length
        : null;
    const avgWeightKg =
      weightVals.length > 0
        ? weightVals.reduce((acc, v) => acc + v, 0) / weightVals.length
        : null;

    let weightChangeKg: number | null = null;
    if (avgWeightKg !== null) {
      if (firstLoggedWeekWeight === null) {
        firstLoggedWeekWeight = avgWeightKg;
      }
      if (prevLoggedWeekWeight !== null) {
        weightChangeKg = avgWeightKg - prevLoggedWeekWeight;
      }
      prevLoggedWeekWeight = avgWeightKg;
      latestLoggedWeekWeight = avgWeightKg;
    }

    weeks.push({
      week,
      phase,
      phaseName,
      startDate: weekDays[0].date,
      endDate: weekDays[weekDays.length - 1].date,
      workoutsDone,
      yesCount,
      partialCount,
      noCount,
      loggedCount,
      adherencePct,
      totalRunDistKm: Number(totalRunDistKm.toFixed(2)),
      targetRunKm: runPlan.weeklyTargetKm,
      avgSleepHrs: avgSleepHrs !== null ? Number(avgSleepHrs.toFixed(2)) : null,
      avgWeightKg: avgWeightKg !== null ? Number(avgWeightKg.toFixed(2)) : null,
      weightChangeKg: weightChangeKg !== null ? Number(weightChangeKg.toFixed(2)) : null,
      days: weekDays,
    });
  }

  const totalWorkoutsDone = weeks.reduce((acc, w) => acc + w.workoutsDone, 0);
  const overallAdherencePct = (totalWorkoutsDone / 84) * 100;
  const totalRunDistKm = Number(
    weeks.reduce((acc, w) => acc + w.totalRunDistKm, 0).toFixed(2)
  );
  const totalPlannedRunKm = PROGRAM_DATA.runningPlan.reduce(
    (acc, r) => acc + r.weeklyTargetKm,
    0
  );
  const avgSleepHrs =
    allSleepValues.length > 0
      ? Number(
          (allSleepValues.reduce((acc, v) => acc + v, 0) / allSleepValues.length).toFixed(2)
        )
      : null;

  const overallWeightChangeKg =
    firstLoggedWeekWeight !== null &&
    latestLoggedWeekWeight !== null &&
    weeks.filter((w) => w.avgWeightKg !== null).length >= 2
      ? Number((latestLoggedWeekWeight - firstLoggedWeekWeight).toFixed(2))
      : null;

  let daysLoggedCount = 0;
  for (const log of logsByDay.values()) {
    if (
      log.completed !== null ||
      log.runDistKm !== null ||
      log.sleepHrs !== null ||
      log.weightKg !== null ||
      log.waterL !== null ||
      log.durationMin !== null ||
      log.notes.trim().length > 0
    ) {
      daysLoggedCount++;
    }
  }

  return {
    weeks,
    overall: {
      totalWorkoutsDone,
      overallAdherencePct,
      totalRunDistKm,
      totalPlannedRunKm,
      avgSleepHrs,
      overallWeightChangeKg,
      daysLoggedCount,
    },
  };
}

/**
 * Computes current active streak and best streak across scheduled workout days.
 * Rest days (Sunday) do not break a streak; 'No' resets the streak.
 */
export function computeStreaks(
  calendar: ComputedCalendarDay[],
  logsByDay: Map<number, DailyLogEntry>
): { currentStreak: number; bestStreak: number } {
  let running = 0;
  let best = 0;
  let latestLoggedStreak = 0;

  // Find the highest day index with a workout completion status logged
  let maxLoggedDay = 0;
  for (const calDay of calendar) {
    const log = logsByDay.get(calDay.day);
    if (log?.completed) {
      maxLoggedDay = calDay.day;
    }
  }

  for (const calDay of calendar) {
    if (calDay.day > maxLoggedDay) break;
    const log = logsByDay.get(calDay.day);

    if (calDay.category === 'rest') {
      if (log?.completed === 'Yes' || log?.completed === 'Partial') {
        running += 1;
        best = Math.max(best, running);
      }
      continue;
    }

    if (log?.completed === 'Yes' || log?.completed === 'Partial') {
      running += 1;
      best = Math.max(best, running);
    } else if (log?.completed === 'No') {
      running = 0;
    } else {
      // Unlogged scheduled workout day prior to a later logged day breaks continuity
      running = 0;
    }
  }

  latestLoggedStreak = running;
  return { currentStreak: latestLoggedStreak, bestStreak: best };
}

/**
 * Checks Spot-Running HIIT Substitute usage within a given day's program week.
 */
export function getWeekSpotHiitUsage(
  calendar: ComputedCalendarDay[],
  logsByDay: Map<number, DailyLogEntry>,
  targetDay: number
): {
  week: number;
  usedDaysInWeek: number[];
  usedCountExcludingTarget: number;
  isSaturdayLongRun: boolean;
  exceedsWeeklyCap: boolean;
} {
  const targetCal = calendar[targetDay - 1];
  const week = targetCal ? targetCal.week : Math.ceil(targetDay / 7);
  const startDay = (week - 1) * 7 + 1;
  const endDay = week * 7;

  const usedDaysInWeek: number[] = [];
  for (let d = startDay; d <= endDay; d++) {
    const log = logsByDay.get(d);
    if (log?.spotHiitUsed) {
      usedDaysInWeek.push(d);
    }
  }

  const usedCountExcludingTarget = usedDaysInWeek.filter((d) => d !== targetDay).length;
  const isSaturdayLongRun = targetCal?.category === 'running-long';

  return {
    week,
    usedDaysInWeek,
    usedCountExcludingTarget,
    isSaturdayLongRun,
    exceedsWeeklyCap: usedCountExcludingTarget >= PROGRAM_DATA.spotRunningHiit.maxPerWeek,
  };
}

export interface ComputedCheckpointRow {
  checkpointId: string;
  checkpointNumber: number;
  label: string;
  dayOffset: number;
  date: string;
  entry: MeasurementEntry | null;
}

export type MeasurementMetricKey =
  | 'weightKg'
  | 'chestCm'
  | 'waistCm'
  | 'hipsCm'
  | 'rightArmCm'
  | 'leftArmCm'
  | 'rightThighCm'
  | 'leftThighCm';

/**
 * Computes measurement checkpoint dates and smart deltas comparing the latest logged
 * value for each metric against the Day 0 Baseline checkpoint.
 */
export function computeMeasurementProgress(
  startDate: string,
  measurementsMap: Map<string, MeasurementEntry>
): {
  checkpoints: ComputedCheckpointRow[];
  deltasFromBaseline: Record<MeasurementMetricKey, number | null>;
  latestValues: Record<MeasurementMetricKey, number | null>;
  latestCheckpointLabel: string | null;
} {
  const checkpoints: ComputedCheckpointRow[] = PROGRAM_DATA.measurementCheckpoints.map((cp) => ({
    checkpointId: cp.id,
    checkpointNumber: cp.checkpointNumber,
    label: cp.label,
    dayOffset: cp.dayOffset,
    date: addCalendarDays(startDate, cp.dayOffset),
    entry: measurementsMap.get(cp.id) ?? null,
  }));

  const metricKeys: MeasurementMetricKey[] = [
    'weightKg',
    'chestCm',
    'waistCm',
    'hipsCm',
    'rightArmCm',
    'leftArmCm',
    'rightThighCm',
    'leftThighCm',
  ];

  const baselineEntry = checkpoints[0]?.entry ?? null;
  const deltasFromBaseline = {} as Record<MeasurementMetricKey, number | null>;
  const latestValues = {} as Record<MeasurementMetricKey, number | null>;
  let latestCheckpointLabel: string | null = null;

  for (const cp of checkpoints) {
    if (
      cp.entry &&
      metricKeys.some((k) => cp.entry?.[k] !== null && cp.entry?.[k] !== undefined)
    ) {
      latestCheckpointLabel = cp.label;
    }
  }

  for (const key of metricKeys) {
    let latestVal: number | null = null;
    let latestIdx = -1;

    for (let i = 0; i < checkpoints.length; i++) {
      const val = checkpoints[i].entry?.[key];
      if (typeof val === 'number' && !Number.isNaN(val)) {
        latestVal = val;
        latestIdx = i;
      }
    }

    latestValues[key] = latestVal;
    const baseVal = baselineEntry?.[key];
    if (
      latestVal !== null &&
      latestIdx > 0 &&
      typeof baseVal === 'number' &&
      !Number.isNaN(baseVal)
    ) {
      deltasFromBaseline[key] = Number((latestVal - baseVal).toFixed(1));
    } else {
      deltasFromBaseline[key] = null;
    }
  }

  return {
    checkpoints,
    deltasFromBaseline,
    latestValues,
    latestCheckpointLabel,
  };
}

export interface GoalProgressItem {
  id: string;
  label: string;
  target: string;
  howToCheck: string;
  statusText: string;
  progressPct: number;
  achieved: boolean;
}

export interface DashboardMetrics {
  programStatus: ProgramStatusToday;
  totalWorkoutsDone: number;
  overallAdherencePct: number;
  totalRunDistKm: number;
  startingWeightKg: number;
  latestLoggedWeightKg: number | null;
  weightChangeKg: number | null;
  longestRunKm: number;
  wednesdayAdherencePct: number;
  wednesdayCompletedCount: number;
  wednesdayTotalCount: number;
  currentStreak: number;
  bestStreak: number;
  goalItems: GoalProgressItem[];
}

/**
 * Computes all 8 Dashboard KPIs and the interactive 6-Goal Tracker metrics.
 */
export function computeDashboardMetrics(params: {
  startDate: string;
  startingWeightSetting: number;
  calendar: ComputedCalendarDay[];
  logsByDay: Map<number, DailyLogEntry>;
  measurementsMap: Map<string, MeasurementEntry>;
  todayIso?: string;
}): DashboardMetrics {
  const {
    startDate,
    startingWeightSetting,
    calendar,
    logsByDay,
    measurementsMap,
    todayIso = getLocalTodayIso(),
  } = params;

  const programStatus = getProgramStatusToday(startDate, todayIso);
  const { overall } = computeWeeklySummaries(calendar, logsByDay);
  const { currentStreak, bestStreak } = computeStreaks(calendar, logsByDay);
  const measProgress = computeMeasurementProgress(startDate, measurementsMap);

  // Starting weight prefers Day 0 Baseline measurement, falling back to settings/profile (87 kg)
  const day0Weight = measurementsMap.get('day-0')?.weightKg;
  const startingWeightKg =
    typeof day0Weight === 'number' && day0Weight > 0 ? day0Weight : startingWeightSetting;

  // Latest logged weight checks both daily logs (ordered Day 1..98) and measurement checkpoints
  let latestDailyWeight: { date: string; weight: number } | null = null;
  for (const calDay of calendar) {
    const log = logsByDay.get(calDay.day);
    if (log && typeof log.weightKg === 'number' && log.weightKg > 0) {
      latestDailyWeight = { date: calDay.date, weight: log.weightKg };
    }
  }

  let latestMeasWeight: { date: string; weight: number } | null = null;
  for (const cp of measProgress.checkpoints) {
    if (cp.entry && typeof cp.entry.weightKg === 'number' && cp.entry.weightKg > 0) {
      latestMeasWeight = { date: cp.date, weight: cp.entry.weightKg };
    }
  }

  let latestLoggedWeightKg: number | null = null;
  if (latestDailyWeight && latestMeasWeight) {
    latestLoggedWeightKg =
      latestDailyWeight.date >= latestMeasWeight.date
        ? latestDailyWeight.weight
        : latestMeasWeight.weight;
  } else {
    latestLoggedWeightKg = latestDailyWeight?.weight ?? latestMeasWeight?.weight ?? null;
  }

  const weightChangeKg =
    latestLoggedWeightKg !== null
      ? Number((latestLoggedWeightKg - startingWeightKg).toFixed(1))
      : null;

  // Longest run & Wednesday Chest-day adherence
  let longestRunKm = 0;
  let wednesdayTotalCount = 0;
  let wednesdayDoneScore = 0;
  let coreDaysDone = 0;
  let phase4StrengthDone = 0;
  let phase4StrengthTotal = 0;
  let fridayBulgarianPhase4Done = false;

  for (const calDay of calendar) {
    const log = logsByDay.get(calDay.day);
    if (log?.runDistKm && log.runDistKm > longestRunKm) {
      longestRunKm = log.runDistKm;
    }

    if (calDay.weekday === 'Wednesday') {
      wednesdayTotalCount++;
      if (log?.completed === 'Yes') wednesdayDoneScore += 1;
      if (log?.completed === 'Partial') wednesdayDoneScore += 0.5;
    }

    if (
      (calDay.category === 'strength-full' ||
        calDay.category === 'strength-upper' ||
        calDay.category === 'strength-lower') &&
      (log?.completed === 'Yes' || log?.completed === 'Partial')
    ) {
      coreDaysDone++;
    }

    if (
      calDay.phase === 4 &&
      (calDay.category === 'strength-full' ||
        calDay.category === 'strength-upper' ||
        calDay.category === 'strength-lower')
    ) {
      phase4StrengthTotal++;
      if (log?.completed === 'Yes') phase4StrengthDone++;
      if (
        calDay.weekday === 'Friday' &&
        log?.completed === 'Yes' &&
        (log.setCompletions?.['friday-bulgarian-split-squat']?.every(Boolean) ?? true)
      ) {
        fridayBulgarianPhase4Done = true;
      }
    }
  }

  const wednesdayAdherencePct =
    wednesdayTotalCount > 0 ? (wednesdayDoneScore / wednesdayTotalCount) * 100 : 0;
  const waistDelta = measProgress.deltasFromBaseline.waistCm;

  const goalItems: GoalProgressItem[] = PROGRAM_DATA.goals.map((g) => {
    if (g.id === 'run-10-km-with-ease') {
      const pct = Math.min(100, Math.round((longestRunKm / 10) * 100));
      return {
        id: g.id,
        label: g.dashboardLabel,
        target: g.dashboardTarget,
        howToCheck: g.dashboardHowToCheck,
        statusText: `Longest run: ${longestRunKm.toFixed(1)} / 10.0 km`,
        progressPct: pct,
        achieved: longestRunKm >= 10,
      };
    }

    if (g.id === 'build-proper-leg-strength') {
      const friCount = calendar.filter(
        (d) =>
          d.weekday === 'Friday' &&
          (logsByDay.get(d.day)?.completed === 'Yes' ||
            logsByDay.get(d.day)?.completed === 'Partial')
      ).length;
      const pct = Math.min(100, Math.round((friCount / 14) * 100));
      return {
        id: g.id,
        label: g.dashboardLabel,
        target: g.dashboardTarget,
        howToCheck: g.dashboardHowToCheck,
        statusText: fridayBulgarianPhase4Done
          ? 'Phase 4 leg target hit'
          : `${friCount} / 14 Friday leg sessions done`,
        progressPct: pct,
        achieved: fridayBulgarianPhase4Done,
      };
    }

    if (g.id === 'reduce-chest-fat-shape-chest') {
      const pct = Math.min(100, Math.round(wednesdayAdherencePct));
      return {
        id: g.id,
        label: g.dashboardLabel,
        target: g.dashboardTarget,
        howToCheck: g.dashboardHowToCheck,
        statusText: `Wed Chest Adherence: ${wednesdayAdherencePct.toFixed(0)}% (${wednesdayDoneScore}/${wednesdayTotalCount})`,
        progressPct: pct,
        achieved: wednesdayDoneScore >= wednesdayTotalCount,
      };
    }

    if (g.id === 'visible-6-pack-abs') {
      const pct = Math.min(100, Math.round((coreDaysDone / 42) * 100));
      const waistLabel =
        waistDelta !== null
          ? `Waist ${waistDelta > 0 ? '+' : ''}${waistDelta.toFixed(1)} cm`
          : 'Log Day 0+ waist cm';
      return {
        id: g.id,
        label: g.dashboardLabel,
        target: g.dashboardTarget,
        howToCheck: g.dashboardHowToCheck,
        statusText: `${coreDaysDone}/42 core days · ${waistLabel}`,
        progressPct: pct,
        achieved: coreDaysDone >= 36 && waistDelta !== null && waistDelta <= -3,
      };
    }

    if (g.id === 'increase-overall-body-strength') {
      const pct =
        phase4StrengthTotal > 0
          ? Math.min(100, Math.round((phase4StrengthDone / phase4StrengthTotal) * 100))
          : 0;
      return {
        id: g.id,
        label: g.dashboardLabel,
        target: g.dashboardTarget,
        howToCheck: g.dashboardHowToCheck,
        statusText: `Phase 4 strength: ${phase4StrengthDone}/${phase4StrengthTotal} sessions`,
        progressPct: pct,
        achieved: phase4StrengthTotal > 0 && phase4StrengthDone === phase4StrengthTotal,
      };
    }

    // Athletic physique
    const pct = Math.min(100, Math.round(overall.overallAdherencePct));
    return {
      id: g.id,
      label: g.dashboardLabel,
      target: g.dashboardTarget,
      howToCheck: g.dashboardHowToCheck,
      statusText: `98-day adherence: ${overall.overallAdherencePct.toFixed(1)}% · ${overall.totalRunDistKm.toFixed(1)} km`,
      progressPct: pct,
      achieved: overall.overallAdherencePct >= 85 && overall.daysLoggedCount >= 84,
    };
  });

  return {
    programStatus,
    totalWorkoutsDone: overall.totalWorkoutsDone,
    overallAdherencePct: overall.overallAdherencePct,
    totalRunDistKm: overall.totalRunDistKm,
    startingWeightKg,
    latestLoggedWeightKg,
    weightChangeKg,
    longestRunKm,
    wednesdayAdherencePct,
    wednesdayCompletedCount: wednesdayDoneScore,
    wednesdayTotalCount,
    currentStreak,
    bestStreak,
    goalItems,
  };
}
