export type PhaseNumber = 1 | 2 | 3 | 4;

export type WeekdayName =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type WorkoutCategory =
  | 'strength-full'
  | 'running-intervals'
  | 'strength-upper'
  | 'running-tempo'
  | 'strength-lower'
  | 'running-long'
  | 'rest';

export type CompletionStatus = 'Yes' | 'Partial' | 'No';

export type TimeOfDayPreference = 'morning' | 'evening';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ProfileSummary {
  title: string;
  subtitle: string;
  ageGender: string;
  location: string;
  startingWeightLabel: string;
  startingWeightKg: number;
  targetWeightKg: number;
  dailyWaterGoalL: number;
  sleepGoalHrs: number;
  occupationWindow: string;
  equipment: string;
  environment: string;
  preferredTime: string;
  defaultStartDate: string; // YYYY-MM-DD
}

export interface ProgramGoal {
  id: string;
  goal: string;
  addressedIn: string;
  dashboardLabel: string;
  dashboardTarget: string;
  dashboardHowToCheck: string;
}

export interface BengaluruRunningContext {
  title: string;
  description: string;
}

export interface WorkbookSectionInfo {
  sheetName: string;
  description: string;
}

export interface WeekdayWorkoutRule {
  weekday: WeekdayName;
  workoutType: string;
  referenceSheet: string;
  category: WorkoutCategory;
}

export interface WeeklySplitRow {
  day: WeekdayName;
  focus: string;
  morningOption: string;
  eveningOption: string;
  duration: string;
  category: WorkoutCategory;
}

export interface PhasePrescription {
  phase: PhaseNumber;
  rawText: string;
  sets: number;
  repsOrHold: string;
  restSeconds: number | null;
  notes: string[];
  isSkipped: boolean;
}

export type StrengthTemplateGroup = 'monday' | 'wednesday' | 'friday' | 'core-bank';

export interface StrengthExerciseTemplate {
  id: string;
  group: StrengthTemplateGroup;
  dayLabel: string;
  name: string;
  targetArea: string;
  progressionTechnique: string;
  isFinisher: boolean;
  libraryExerciseId: string;
  phases: Record<PhaseNumber, PhasePrescription>;
}

export interface RunningWeekPlan {
  week: number;
  phase: PhaseNumber;
  phaseLabel: string;
  tuesdayIntervals: string;
  thursdayTempo: string;
  saturdayLongRun: string;
  weeklyTargetText: string;
  weeklyTargetKm: number;
  tuesdayApproxKm: number | null;
  thursdayApproxKm: number | null;
  saturdayTargetKm: number | null;
  isTaperWeek: boolean;
  isGoalWeek: boolean;
}

export interface SpotRunningHiitRule {
  title: string;
  description: string;
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  cooldownSeconds: number;
  maxPerWeek: number;
}

export type ExerciseLibraryCategory = 'strength' | 'core' | 'warmup' | 'cooldown';

export interface ExerciseLibraryItem {
  id: string;
  name: string;
  musclesWorked: string;
  equipment: string;
  formCue: string;
  commonMistake: string;
  category: ExerciseLibraryCategory;
}

export interface MeasurementCheckpointSeed {
  id: string;
  checkpointNumber: number;
  label: string;
  dayOffset: number;
}

export interface HowToMeasureItem {
  area: string;
  instruction: string;
}

export interface ProgramData {
  profile: ProfileSummary;
  goals: ProgramGoal[];
  bengaluruContext: BengaluruRunningContext;
  workbookOrganization: WorkbookSectionInfo[];
  generalRules: string[];
  weekdayLookup: Record<WeekdayName, WeekdayWorkoutRule>;
  weeklySplit: WeeklySplitRow[];
  coreFinisherNote: string;
  strengthTemplates: {
    monday: StrengthExerciseTemplate[];
    wednesday: StrengthExerciseTemplate[];
    friday: StrengthExerciseTemplate[];
    coreBank: StrengthExerciseTemplate[];
  };
  runningPlan: RunningWeekPlan[];
  spotRunningHiit: SpotRunningHiitRule;
  runningSafetyTips: string[];
  exerciseLibrary: ExerciseLibraryItem[];
  measurementCheckpoints: MeasurementCheckpointSeed[];
  howToMeasure: HowToMeasureItem[];
}

export interface ComputedCalendarDay {
  day: number; // 1..98
  date: string; // YYYY-MM-DD
  weekday: WeekdayName;
  month: number; // 1..4
  week: number; // 1..14
  phase: PhaseNumber;
  phaseName: string;
  workoutType: string;
  referenceSheet: string;
  category: WorkoutCategory;
}

export interface DailyLogEntry {
  day: number; // 1..98 (primary key)
  completed: CompletionStatus | null;
  durationMin: number | null;
  runDistKm: number | null;
  sleepHrs: number | null;
  energy: 1 | 2 | 3 | 4 | 5 | null;
  weightKg: number | null;
  waterL: number | null;
  notes: string;
  timeOfDay: TimeOfDayPreference | null;
  warmupDone: boolean;
  cooldownDone: boolean;
  spotHiitUsed: boolean;
  setCompletions: Record<string, boolean[]>;
  selectedCoreFinishers: string[];
  updatedAt: string;
}

export interface MeasurementEntry {
  checkpointId: string; // primary key e.g. 'day-0'
  dayOffset: number;
  weightKg: number | null;
  chestCm: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  rightArmCm: number | null;
  leftArmCm: number | null;
  rightThighCm: number | null;
  leftThighCm: number | null;
  photosTaken: 'Yes' | 'No' | null;
  updatedAt: string;
}

export interface ProgressPhoto {
  id: string;
  checkpointId: string;
  angle: 'front' | 'side' | 'back';
  dataUrl: string;
  width: number;
  height: number;
  createdAt: string;
}

export interface UserSettings {
  id: 'default';
  startDate: string; // YYYY-MM-DD
  startingWeightKg: number;
  targetWeightKg: number;
  dailyWaterGoalL: number;
  sleepGoalHrs: number;
  preferredTime: TimeOfDayPreference;
  theme: ThemeMode;
  isDemoDataLoaded?: boolean;
  updatedAt: string;
}
