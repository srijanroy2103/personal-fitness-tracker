import * as XLSX from 'xlsx';
import { PROGRAM_DATA } from '../data/programData';
import type {
  ComputedCalendarDay,
  DailyLogEntry,
  MeasurementEntry,
  ProgressPhoto,
  UserSettings,
} from '../types/program';
import {
  computeDashboardMetrics,
  computeMeasurementProgress,
  computeWeeklySummaries,
  formatDisplayDate,
} from '../utils/calculations';

export interface FitnessBackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  app: 'personal-fitness-tracker';
  settings: UserSettings;
  dailyLogs: DailyLogEntry[];
  measurements: MeasurementEntry[];
  photos: ProgressPhoto[];
}

export function buildJsonBackup(params: {
  settings: UserSettings;
  dailyLogs: DailyLogEntry[];
  measurements: MeasurementEntry[];
  photos: ProgressPhoto[];
}): FitnessBackupPayload {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    app: 'personal-fitness-tracker',
    settings: params.settings,
    dailyLogs: [...params.dailyLogs].sort((a, b) => a.day - b.day),
    measurements: [...params.measurements].sort((a, b) => a.dayOffset - b.dayOffset),
    photos: params.photos,
  };
}

export function downloadJsonFile(payload: FitnessBackupPayload, filename?: string): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    filename || `90-day-fitness-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Validates imported JSON payload strictly before mutating local IndexedDB state.
 */
export function parseAndValidateBackupJson(rawText: string): FitnessBackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup JSON must be an object.');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'personal-fitness-tracker') {
    throw new Error('Unrecognized backup format (missing app identifier).');
  }
  if (obj.schemaVersion !== 1) {
    throw new Error(`Unsupported backup schema version: ${String(obj.schemaVersion)}`);
  }

  if (!obj.settings || typeof obj.settings !== 'object') {
    throw new Error('Backup is missing valid settings.');
  }
  const settingsObj = obj.settings as Record<string, unknown>;
  if (
    typeof settingsObj.startDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(settingsObj.startDate)
  ) {
    throw new Error('Backup settings.startDate must be YYYY-MM-DD.');
  }

  if (!Array.isArray(obj.dailyLogs)) {
    throw new Error('Backup is missing dailyLogs array.');
  }
  for (const log of obj.dailyLogs) {
    if (!log || typeof log !== 'object') {
      throw new Error('Invalid entry inside dailyLogs.');
    }
    const day = (log as Record<string, unknown>).day;
    if (typeof day !== 'number' || day < 1 || day > 98) {
      throw new Error(`Invalid dailyLogs day number: ${String(day)}`);
    }
  }

  if (!Array.isArray(obj.measurements)) {
    throw new Error('Backup is missing measurements array.');
  }

  const photos = Array.isArray(obj.photos) ? (obj.photos as ProgressPhoto[]) : [];

  return {
    schemaVersion: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    app: 'personal-fitness-tracker',
    settings: {
      ...(settingsObj as unknown as UserSettings),
      id: 'default',
    },
    dailyLogs: obj.dailyLogs as DailyLogEntry[],
    measurements: obj.measurements as MeasurementEntry[],
    photos,
  };
}

/**
 * Exports current tracker state to a multi-sheet .xlsx workbook matching the user's Excel format.
 */
export function exportTrackerToXlsx(params: {
  settings: UserSettings;
  calendar: ComputedCalendarDay[];
  logsByDay: Map<number, DailyLogEntry>;
  measurementsMap: Map<string, MeasurementEntry>;
}): void {
  const { settings, calendar, logsByDay, measurementsMap } = params;
  const wb = XLSX.utils.book_new();

  // Sheet 1: Overview
  const overviewRows = [
    ['90-DAY HOME STRENGTH & 10K RUNNING PROGRAM — EXPORT'],
    ['Start Date', settings.startDate],
    ['Starting Weight (kg)', settings.startingWeightKg],
    ['Target Weight (kg)', settings.targetWeightKg],
    ['Daily Water Goal (L)', settings.dailyWaterGoalL],
    ['Sleep Goal (hrs)', settings.sleepGoalHrs],
    ['Preferred Workout Time', settings.preferredTime],
    ['Exported At', new Date().toISOString()],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(overviewRows), '0. Overview');

  // Sheet 2: Daily Tracker
  const dailyHeader = [
    'Day #',
    'Date',
    'Weekday',
    'Week',
    'Phase',
    'Workout Assigned',
    'Completed?',
    'Duration (min)',
    'Run Dist (km)',
    'Sleep (hrs)',
    'Energy (1-5)',
    'Weight (kg)',
    'Water (L)',
    'Spot HIIT Used',
    'Notes',
  ];
  const dailyRows = calendar.map((c) => {
    const log = logsByDay.get(c.day);
    return [
      c.day,
      c.date,
      c.weekday,
      c.week,
      c.phaseName,
      c.workoutType,
      log?.completed ?? '',
      log?.durationMin ?? '',
      log?.runDistKm ?? '',
      log?.sleepHrs ?? '',
      log?.energy ?? '',
      log?.weightKg ?? '',
      log?.waterL ?? '',
      log?.spotHiitUsed ? 'Yes' : 'No',
      log?.notes ?? '',
    ];
  });
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([dailyHeader, ...dailyRows]),
    '6. Daily Tracker'
  );

  // Sheet 3: Weekly Summary
  const { weeks, overall } = computeWeeklySummaries(calendar, logsByDay);
  const weeklyHeader = [
    'Week',
    'Phase',
    'Start Date',
    'End Date',
    'Workouts Done / 6',
    'Adherence %',
    'Total Run Dist (km)',
    'Target Run (km)',
    'Avg Sleep (hrs)',
    'Avg Weight (kg)',
    'Weight Change (kg)',
  ];
  const weeklyRows = weeks.map((w) => [
    w.week,
    w.phaseName,
    w.startDate,
    w.endDate,
    w.workoutsDone,
    `${w.adherencePct.toFixed(1)}%`,
    w.totalRunDistKm,
    w.targetRunKm,
    w.avgSleepHrs ?? '',
    w.avgWeightKg ?? '',
    w.weightChangeKg ?? '',
  ]);
  weeklyRows.push([
    'TOTAL / OVERALL' as unknown as number,
    '',
    '',
    '',
    overall.totalWorkoutsDone,
    `${overall.overallAdherencePct.toFixed(1)}%`,
    overall.totalRunDistKm,
    overall.totalPlannedRunKm,
    overall.avgSleepHrs ?? '',
    '',
    overall.overallWeightChangeKg ?? '',
  ]);
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([weeklyHeader, ...weeklyRows]),
    '7. Weekly Summary'
  );

  // Sheet 4: Measurements
  const measProgress = computeMeasurementProgress(settings.startDate, measurementsMap);
  const measHeader = [
    'Checkpoint',
    'Date',
    'Weight (kg)',
    'Chest (cm)',
    'Waist (cm)',
    'Hips (cm)',
    'R.Arm (cm)',
    'L.Arm (cm)',
    'R.Thigh (cm)',
    'L.Thigh (cm)',
    'Photos Taken?',
  ];
  const measRows = measProgress.checkpoints.map((cp) => [
    cp.label,
    formatDisplayDate(cp.date, 'medium'),
    cp.entry?.weightKg ?? '',
    cp.entry?.chestCm ?? '',
    cp.entry?.waistCm ?? '',
    cp.entry?.hipsCm ?? '',
    cp.entry?.rightArmCm ?? '',
    cp.entry?.leftArmCm ?? '',
    cp.entry?.rightThighCm ?? '',
    cp.entry?.leftThighCm ?? '',
    cp.entry?.photosTaken ?? '',
  ]);
  measRows.push([
    'DELTA FROM BASELINE',
    '',
    measProgress.deltasFromBaseline.weightKg ?? '',
    measProgress.deltasFromBaseline.chestCm ?? '',
    measProgress.deltasFromBaseline.waistCm ?? '',
    measProgress.deltasFromBaseline.hipsCm ?? '',
    measProgress.deltasFromBaseline.rightArmCm ?? '',
    measProgress.deltasFromBaseline.leftArmCm ?? '',
    measProgress.deltasFromBaseline.rightThighCm ?? '',
    measProgress.deltasFromBaseline.leftThighCm ?? '',
    '',
  ]);
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([measHeader, ...measRows]),
    '8. Measurements'
  );

  // Sheet 5: Dashboard Snapshot
  const dash = computeDashboardMetrics({
    startDate: settings.startDate,
    startingWeightSetting: settings.startingWeightKg,
    calendar,
    logsByDay,
    measurementsMap,
  });
  const dashRows = [
    ['90-DAY PROGRESS DASHBOARD'],
    ['Program Day (today)', dash.programStatus.label],
    ['Current Phase (today)', dash.programStatus.phaseLabel],
    ['Total Workouts Completed (of 84)', dash.totalWorkoutsDone],
    ['Overall Adherence %', `${dash.overallAdherencePct.toFixed(1)}%`],
    ['Total Distance Run so far (km)', dash.totalRunDistKm],
    ['Starting Weight (kg)', dash.startingWeightKg],
    ['Latest Logged Weight (kg)', dash.latestLoggedWeightKg ?? '—'],
    ['Weight Change (kg)', dash.weightChangeKg ?? '—'],
    [],
    ['GOAL', 'TARGET', 'PROGRESS'],
    ...dash.goalItems.map((g) => [g.label, g.target, g.statusText]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dashRows), '9. Dashboard');

  // Keep reference to workbook data so Running Plan is available too
  const runHeader = ['Week', 'Phase', 'Tuesday Intervals', 'Thursday Tempo', 'Saturday Long Run', 'Target'];
  const runRows = PROGRAM_DATA.runningPlan.map((r) => [
    r.week,
    r.phaseLabel,
    r.tuesdayIntervals,
    r.thursdayTempo,
    r.saturdayLongRun,
    r.weeklyTargetText,
  ]);
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([runHeader, ...runRows]),
    '4. Running Plan'
  );

  XLSX.writeFile(wb, `90-Day_Fitness_Export_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
