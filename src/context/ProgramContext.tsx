import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { PROGRAM_DATA } from '../data/programData';
import {
  clearAllUserData,
  compressImageFile,
  createDefaultSettings,
  createEmptyDailyLog,
  createEmptyMeasurement,
  db,
  ensureSeededDatabase,
  populateDemoData,
} from '../db/database';
import { parseAndValidateBackupJson } from '../services/exportImport';
import type {
  ComputedCalendarDay,
  DailyLogEntry,
  ExerciseLibraryItem,
  MeasurementEntry,
  ProgressPhoto,
  UserSettings,
} from '../types/program';
import { playTimerCue } from '../utils/audio';
import {
  computeDashboardMetrics,
  computeMeasurementProgress,
  computeWeeklySummaries,
  generateProgramCalendar,
  type DashboardMetrics,
  type OverallSummaryStats,
  type WeeklySummaryRow,
} from '../utils/calculations';
import { useTheme } from './ThemeContext';

export type TimerMode = 'rest' | 'hiit';
export type HiitPhase = 'work' | 'rest' | 'cooldown' | 'done';

export interface FloatingTimerState {
  isOpen: boolean;
  isMinimized: boolean;
  mode: TimerMode;
  isRunning: boolean;
  label: string;
  presetSeconds: number;
  remainingSeconds: number;
  soundEnabled: boolean;
  // HIIT 40s ON / 20s OFF x 10 + 120s cooldown
  hiitRound: number;
  hiitTotalRounds: number;
  hiitPhase: HiitPhase;
}

interface ProgramContextValue {
  isReady: boolean;
  settings: UserSettings;
  calendar: ComputedCalendarDay[];
  dailyLogs: DailyLogEntry[];
  logsByDay: Map<number, DailyLogEntry>;
  measurements: MeasurementEntry[];
  measurementsMap: Map<string, MeasurementEntry>;
  photos: ProgressPhoto[];
  weeklySummaries: WeeklySummaryRow[];
  overallSummary: OverallSummaryStats;
  dashboardMetrics: DashboardMetrics;
  measurementProgress: ReturnType<typeof computeMeasurementProgress>;
  activeExerciseCue: ExerciseLibraryItem | null;
  openExerciseCue: (exerciseId: string) => void;
  closeExerciseCue: () => void;
  updateDailyLog: (day: number, patch: Partial<DailyLogEntry>) => Promise<void>;
  updateMeasurement: (checkpointId: string, patch: Partial<MeasurementEntry>) => Promise<void>;
  addProgressPhoto: (
    checkpointId: string,
    angle: 'front' | 'side' | 'back',
    file: File
  ) => Promise<void>;
  deleteProgressPhoto: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  loadDemoData: () => Promise<void>;
  clearAllData: () => Promise<void>;
  importBackupJson: (rawText: string) => Promise<void>;
  timer: FloatingTimerState;
  startRestTimer: (seconds: number, label?: string) => void;
  startHiitTimer: () => void;
  toggleTimerRunning: () => void;
  resetTimer: () => void;
  openTimerDrawer: () => void;
  closeTimerDrawer: () => void;
  minimizeTimerDrawer: () => void;
  toggleTimerSound: () => void;
}

const ProgramContext = createContext<ProgramContextValue | null>(null);

const INITIAL_TIMER: FloatingTimerState = {
  isOpen: false,
  isMinimized: false,
  mode: 'rest',
  isRunning: false,
  label: 'Rest Timer',
  presetSeconds: 60,
  remainingSeconds: 60,
  soundEnabled: true,
  hiitRound: 1,
  hiitTotalRounds: PROGRAM_DATA.spotRunningHiit.rounds,
  hiitPhase: 'work',
};

export const ProgramProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isReady, setIsReady] = useState(false);
  const [activeCueId, setActiveCueId] = useState<string | null>(null);
  const [timer, setTimer] = useState<FloatingTimerState>(INITIAL_TIMER);
  const { setTheme } = useTheme();
  const prevTimerPhaseRef = useRef<{ remaining: number; phase: HiitPhase; mode: TimerMode }>({
    remaining: INITIAL_TIMER.remainingSeconds,
    phase: INITIAL_TIMER.hiitPhase,
    mode: INITIAL_TIMER.mode,
  });

  useEffect(() => {
    ensureSeededDatabase()
      .then(() => setIsReady(true))
      .catch((err) => {
        console.error('Database init error:', err);
        setIsReady(true);
      });
  }, []);

  const dbSettings = useLiveQuery(() => db.settings.get('default'), []);
  const dbLogs = useLiveQuery(() => db.dailyLogs.toArray(), []);
  const dbMeasurements = useLiveQuery(() => db.measurements.toArray(), []);
  const dbPhotos = useLiveQuery(() => db.photos.toArray(), []);

  const settings = useMemo<UserSettings>(
    () => dbSettings ?? createDefaultSettings(),
    [dbSettings]
  );

  // Sync theme when Dexie settings load
  useEffect(() => {
    if (dbSettings?.theme) {
      setTheme(dbSettings.theme);
    }
  }, [dbSettings?.theme, setTheme]);

  const dailyLogs = useMemo(() => dbLogs ?? [], [dbLogs]);
  const measurements = useMemo(() => dbMeasurements ?? [], [dbMeasurements]);
  const photos = useMemo(() => dbPhotos ?? [], [dbPhotos]);

  const logsByDay = useMemo(() => {
    const map = new Map<number, DailyLogEntry>();
    for (const log of dailyLogs) {
      map.set(log.day, log);
    }
    return map;
  }, [dailyLogs]);

  const measurementsMap = useMemo(() => {
    const map = new Map<string, MeasurementEntry>();
    for (const m of measurements) {
      map.set(m.checkpointId, m);
    }
    return map;
  }, [measurements]);

  const calendar = useMemo(
    () => generateProgramCalendar(settings.startDate),
    [settings.startDate]
  );

  const { weeks: weeklySummaries, overall: overallSummary } = useMemo(
    () => computeWeeklySummaries(calendar, logsByDay),
    [calendar, logsByDay]
  );

  const measurementProgress = useMemo(
    () => computeMeasurementProgress(settings.startDate, measurementsMap),
    [settings.startDate, measurementsMap]
  );

  const dashboardMetrics = useMemo(
    () =>
      computeDashboardMetrics({
        startDate: settings.startDate,
        startingWeightSetting: settings.startingWeightKg,
        calendar,
        logsByDay,
        measurementsMap,
      }),
    [settings.startDate, settings.startingWeightKg, calendar, logsByDay, measurementsMap]
  );

  const activeExerciseCue = useMemo(
    () => PROGRAM_DATA.exerciseLibrary.find((ex) => ex.id === activeCueId) ?? null,
    [activeCueId]
  );

  const openExerciseCue = useCallback((exerciseId: string) => {
    setActiveCueId(exerciseId);
  }, []);

  const closeExerciseCue = useCallback(() => {
    setActiveCueId(null);
  }, []);

  const updateDailyLog = useCallback(async (day: number, patch: Partial<DailyLogEntry>) => {
    const existing = (await db.dailyLogs.get(day)) ?? createEmptyDailyLog(day);
    const merged: DailyLogEntry = {
      ...existing,
      ...patch,
      day,
      updatedAt: new Date().toISOString(),
    };
    await db.dailyLogs.put(merged);
  }, []);

  const updateMeasurement = useCallback(
    async (checkpointId: string, patch: Partial<MeasurementEntry>) => {
      const seed = PROGRAM_DATA.measurementCheckpoints.find((cp) => cp.id === checkpointId);
      const existing =
        (await db.measurements.get(checkpointId)) ??
        createEmptyMeasurement(checkpointId, seed?.dayOffset ?? 0);
      const merged: MeasurementEntry = {
        ...existing,
        ...patch,
        checkpointId,
        dayOffset: existing.dayOffset,
        updatedAt: new Date().toISOString(),
      };
      await db.measurements.put(merged);
    },
    []
  );

  const addProgressPhoto = useCallback(
    async (checkpointId: string, angle: 'front' | 'side' | 'back', file: File) => {
      const { dataUrl, width, height } = await compressImageFile(file);
      const id = `${checkpointId}-${angle}-${Date.now()}`;
      const photo: ProgressPhoto = {
        id,
        checkpointId,
        angle,
        dataUrl,
        width,
        height,
        createdAt: new Date().toISOString(),
      };
      await db.transaction('rw', db.photos, db.measurements, async () => {
        // Replace existing photo for same checkpoint + angle cleanly or keep multi? Let's replace same checkpoint+angle for neat Before/After pairing!
        const existingSame = await db.photos
          .where('checkpointId')
          .equals(checkpointId)
          .filter((p) => p.angle === angle)
          .toArray();
        if (existingSame.length > 0) {
          await db.photos.bulkDelete(existingSame.map((p) => p.id));
        }
        await db.photos.put(photo);
        const seed = PROGRAM_DATA.measurementCheckpoints.find((cp) => cp.id === checkpointId);
        const meas =
          (await db.measurements.get(checkpointId)) ??
          createEmptyMeasurement(checkpointId, seed?.dayOffset ?? 0);
        await db.measurements.put({
          ...meas,
          photosTaken: 'Yes',
          updatedAt: new Date().toISOString(),
        });
      });
    },
    []
  );

  const deleteProgressPhoto = useCallback(async (id: string) => {
    await db.photos.delete(id);
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      const current = (await db.settings.get('default')) ?? createDefaultSettings();
      const merged: UserSettings = {
        ...current,
        ...patch,
        id: 'default',
        updatedAt: new Date().toISOString(),
      };
      if (patch.theme) {
        setTheme(patch.theme);
      }
      await db.settings.put(merged);
    },
    [setTheme]
  );

  const loadDemoData = useCallback(async () => {
    await populateDemoData();
  }, []);

  const clearAllData = useCallback(async () => {
    await clearAllUserData(true);
  }, []);

  const importBackupJson = useCallback(
    async (rawText: string) => {
      const payload = parseAndValidateBackupJson(rawText);
      await db.transaction(
        'rw',
        db.settings,
        db.dailyLogs,
        db.measurements,
        db.photos,
        async () => {
          await db.settings.put(payload.settings);
          await db.dailyLogs.clear();
          if (payload.dailyLogs.length > 0) {
            await db.dailyLogs.bulkPut(payload.dailyLogs);
          }
          await db.measurements.clear();
          if (payload.measurements.length > 0) {
            await db.measurements.bulkPut(payload.measurements);
          } else {
            const emptyMeas = PROGRAM_DATA.measurementCheckpoints.map((cp) =>
              createEmptyMeasurement(cp.id, cp.dayOffset)
            );
            await db.measurements.bulkPut(emptyMeas);
          }
          await db.photos.clear();
          if (payload.photos.length > 0) {
            await db.photos.bulkPut(payload.photos);
          }
        }
      );
      if (payload.settings.theme) {
        setTheme(payload.settings.theme);
      }
    },
    [setTheme]
  );

  // Floating Timer Tick Effect
  useEffect(() => {
    if (!timer.isRunning) return;
    const interval = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev.isRunning) return prev;
        if (prev.remainingSeconds > 1) {
          return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
        }

        // Transition when reaching 0
        if (prev.mode === 'rest') {
          return {
            ...prev,
            remainingSeconds: 0,
            isRunning: false,
          };
        }

        // HIIT Mode state machine: 40s ON / 20s OFF x 10 + 120s cooldown
        const rule = PROGRAM_DATA.spotRunningHiit;
        if (prev.hiitPhase === 'work') {
          if (prev.hiitRound >= prev.hiitTotalRounds) {
            return {
              ...prev,
              hiitPhase: 'cooldown',
              remainingSeconds: rule.cooldownSeconds,
              presetSeconds: rule.cooldownSeconds,
              label: 'HIIT Cool-Down Jog',
            };
          }
          return {
            ...prev,
            hiitPhase: 'rest',
            remainingSeconds: rule.restSeconds,
            presetSeconds: rule.restSeconds,
            label: `HIIT Rest (Round ${prev.hiitRound}/${prev.hiitTotalRounds})`,
          };
        }

        if (prev.hiitPhase === 'rest') {
          const nextRound = prev.hiitRound + 1;
          return {
            ...prev,
            hiitRound: nextRound,
            hiitPhase: 'work',
            remainingSeconds: rule.workSeconds,
            presetSeconds: rule.workSeconds,
            label: `High-Knees Spot Jog (${nextRound}/${prev.hiitTotalRounds})`,
          };
        }

        // Cooldown completed
        return {
          ...prev,
          hiitPhase: 'done',
          remainingSeconds: 0,
          isRunning: false,
          label: 'HIIT Session Complete',
        };
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timer.isRunning]);

  // Audio cue side-effects on transitions
  useEffect(() => {
    const prev = prevTimerPhaseRef.current;
    if (timer.soundEnabled) {
      if (timer.mode === 'rest' && prev.remaining === 1 && timer.remainingSeconds === 0) {
        playTimerCue('complete');
      } else if (timer.mode === 'hiit' && prev.phase !== timer.hiitPhase) {
        if (timer.hiitPhase === 'work') playTimerCue('work');
        else if (timer.hiitPhase === 'rest' || timer.hiitPhase === 'cooldown')
          playTimerCue('rest');
        else if (timer.hiitPhase === 'done') playTimerCue('complete');
      }
    }
    prevTimerPhaseRef.current = {
      remaining: timer.remainingSeconds,
      phase: timer.hiitPhase,
      mode: timer.mode,
    };
  }, [timer.remainingSeconds, timer.hiitPhase, timer.mode, timer.soundEnabled]);

  const startRestTimer = useCallback((seconds: number, label?: string) => {
    setTimer((prev) => ({
      ...prev,
      isOpen: true,
      isMinimized: false,
      mode: 'rest',
      isRunning: true,
      presetSeconds: seconds,
      remainingSeconds: seconds,
      label: label || `Rest · ${seconds}s`,
    }));
  }, []);

  const startHiitTimer = useCallback(() => {
    const rule = PROGRAM_DATA.spotRunningHiit;
    if (timer.soundEnabled) playTimerCue('work');
    setTimer((prev) => ({
      ...prev,
      isOpen: true,
      isMinimized: false,
      mode: 'hiit',
      isRunning: true,
      presetSeconds: rule.workSeconds,
      remainingSeconds: rule.workSeconds,
      hiitRound: 1,
      hiitTotalRounds: rule.rounds,
      hiitPhase: 'work',
      label: `High-Knees Spot Jog (1/${rule.rounds})`,
    }));
  }, [timer.soundEnabled]);

  const toggleTimerRunning = useCallback(() => {
    setTimer((prev) => {
      if (prev.remainingSeconds === 0) {
        if (prev.mode === 'rest') {
          return { ...prev, remainingSeconds: prev.presetSeconds, isRunning: true };
        }
        const rule = PROGRAM_DATA.spotRunningHiit;
        return {
          ...prev,
          hiitPhase: 'work',
          hiitRound: 1,
          presetSeconds: rule.workSeconds,
          remainingSeconds: rule.workSeconds,
          label: `High-Knees Spot Jog (1/${rule.rounds})`,
          isRunning: true,
        };
      }
      return { ...prev, isRunning: !prev.isRunning };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setTimer((prev) => {
      if (prev.mode === 'rest') {
        return {
          ...prev,
          isRunning: false,
          remainingSeconds: prev.presetSeconds,
        };
      }
      const rule = PROGRAM_DATA.spotRunningHiit;
      return {
        ...prev,
        isRunning: false,
        hiitPhase: 'work',
        hiitRound: 1,
        presetSeconds: rule.workSeconds,
        remainingSeconds: rule.workSeconds,
        label: `High-Knees Spot Jog (1/${rule.rounds})`,
      };
    });
  }, []);

  const openTimerDrawer = useCallback(() => {
    setTimer((prev) => ({ ...prev, isOpen: true, isMinimized: false }));
  }, []);

  const closeTimerDrawer = useCallback(() => {
    setTimer((prev) => ({ ...prev, isOpen: false, isRunning: false }));
  }, []);

  const minimizeTimerDrawer = useCallback(() => {
    setTimer((prev) => ({ ...prev, isMinimized: !prev.isMinimized }));
  }, []);

  const toggleTimerSound = useCallback(() => {
    setTimer((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const value: ProgramContextValue = {
    isReady,
    settings,
    calendar,
    dailyLogs,
    logsByDay,
    measurements,
    measurementsMap,
    photos,
    weeklySummaries,
    overallSummary,
    dashboardMetrics,
    measurementProgress,
    activeExerciseCue,
    openExerciseCue,
    closeExerciseCue,
    updateDailyLog,
    updateMeasurement,
    addProgressPhoto,
    deleteProgressPhoto,
    updateSettings,
    loadDemoData,
    clearAllData,
    importBackupJson,
    timer,
    startRestTimer,
    startHiitTimer,
    toggleTimerRunning,
    resetTimer,
    openTimerDrawer,
    closeTimerDrawer,
    minimizeTimerDrawer,
    toggleTimerSound,
  };

  return <ProgramContext.Provider value={value}>{children}</ProgramContext.Provider>;
};

export function useProgram(): ProgramContextValue {
  const ctx = useContext(ProgramContext);
  if (!ctx) {
    throw new Error('useProgram must be used within ProgramProvider');
  }
  return ctx;
}
