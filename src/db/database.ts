import Dexie, { type Table } from 'dexie';
import { PROGRAM_DATA } from '../data/programData';
import type {
  DailyLogEntry,
  MeasurementEntry,
  ProgressPhoto,
  ThemeMode,
  UserSettings,
} from '../types/program';

export class FitnessTrackerDatabase extends Dexie {
  dailyLogs!: Table<DailyLogEntry, number>;
  measurements!: Table<MeasurementEntry, string>;
  photos!: Table<ProgressPhoto, string>;
  settings!: Table<UserSettings, string>;

  constructor() {
    super('PersonalFitnessTrackerDB');
    this.version(1).stores({
      dailyLogs: '&day, updatedAt',
      measurements: '&checkpointId, dayOffset, updatedAt',
      photos: '&id, checkpointId, angle, createdAt',
      settings: '&id',
    });
  }
}

export const db = new FitnessTrackerDatabase();

export function createDefaultSettings(): UserSettings {
  const savedTheme = (typeof localStorage !== 'undefined'
    ? localStorage.getItem('pft_theme')
    : null) as ThemeMode | null;

  return {
    id: 'default',
    startDate: PROGRAM_DATA.profile.defaultStartDate,
    startingWeightKg: PROGRAM_DATA.profile.startingWeightKg,
    targetWeightKg: PROGRAM_DATA.profile.targetWeightKg,
    dailyWaterGoalL: PROGRAM_DATA.profile.dailyWaterGoalL,
    sleepGoalHrs: PROGRAM_DATA.profile.sleepGoalHrs,
    preferredTime: 'morning',
    theme: savedTheme && ['light', 'dark', 'system'].includes(savedTheme) ? savedTheme : 'system',
    isDemoDataLoaded: false,
    updatedAt: new Date().toISOString(),
  };
}

export function createEmptyDailyLog(day: number): DailyLogEntry {
  return {
    day,
    completed: null,
    durationMin: null,
    runDistKm: null,
    sleepHrs: null,
    energy: null,
    weightKg: null,
    waterL: null,
    notes: '',
    timeOfDay: null,
    warmupDone: false,
    cooldownDone: false,
    spotHiitUsed: false,
    setCompletions: {},
    selectedCoreFinishers: [],
    updatedAt: new Date().toISOString(),
  };
}

export function createEmptyMeasurement(checkpointId: string, dayOffset: number): MeasurementEntry {
  return {
    checkpointId,
    dayOffset,
    weightKg: null,
    chestCm: null,
    waistCm: null,
    hipsCm: null,
    rightArmCm: null,
    leftArmCm: null,
    rightThighCm: null,
    leftThighCm: null,
    photosTaken: null,
    updatedAt: new Date().toISOString(),
  };
}

export async function ensureSeededDatabase(): Promise<void> {
  const existingSettings = await db.settings.get('default');
  if (!existingSettings) {
    await db.settings.put(createDefaultSettings());
  }

  const existingMeasCount = await db.measurements.count();
  if (existingMeasCount === 0) {
    const seededMeas = PROGRAM_DATA.measurementCheckpoints.map((cp) =>
      createEmptyMeasurement(cp.id, cp.dayOffset)
    );
    await db.measurements.bulkPut(seededMeas);
  }
}

/**
 * Generates realistic multi-week sample demo data (Days 1–42 / Weeks 1–6) so users can test
 * dashboards, adherence math, running progression, sparse weight trends, and measurement checkpoints.
 */
export async function populateDemoData(): Promise<void> {
  const now = new Date().toISOString();
  const demoLogs: DailyLogEntry[] = [];

  for (let day = 1; day <= 42; day++) {
    const weekdayIdx = day % 7; // Day 1 Tue (if Aug 4), pattern works for any start date cleanly
    const isSundayRest = weekdayIdx === 6; // Wait: we inspect day modulo or generate general pattern
    const week = Math.ceil(day / 7);

    // Deterministic realistic statuses across 42 days
    let completed: DailyLogEntry['completed'] = 'Yes';
    if (isSundayRest) {
      completed = null;
    } else if (day === 11 || day === 25 || day === 37) {
      completed = 'Partial';
    } else if (day === 17 || day === 31) {
      completed = 'No';
    }

    const isRunSlot = day % 7 === 1 || day % 7 === 3 || day % 7 === 5;
    let runDistKm: number | null = null;
    if (isRunSlot && completed !== 'No') {
      const base = 1.2 + week * 0.45;
      runDistKm =
        day % 7 === 5
          ? Number((2.0 + week * 0.5).toFixed(1))
          : Number((base * (completed === 'Partial' ? 0.6 : 1)).toFixed(1));
    }

    const sleepHrs = Number((6.9 + ((day * 7) % 11) * 0.12).toFixed(1));
    const weightKg = day % 2 === 1 ? Number((87.0 - day * 0.085).toFixed(1)) : null;
    const waterL = Number((2.5 + (day % 4) * 0.25).toFixed(2));
    const durationMin =
      completed === 'No' ? 0 : isSundayRest ? 15 : completed === 'Partial' ? 25 : isRunSlot ? 32 : 42;
    const energy = (completed === 'No' ? 2 : day % 5 === 0 ? 5 : 4) as 1 | 2 | 3 | 4 | 5;

    demoLogs.push({
      day,
      completed,
      durationMin,
      runDistKm,
      sleepHrs,
      energy,
      weightKg,
      waterL,
      notes:
        day === 1
          ? 'Day 1 baseline complete — felt strong!'
          : day === 19
          ? 'Spot-HIIT used due to heavy Bengaluru rain'
          : completed === 'Partial'
          ? 'Shortened session after late WFO commute'
          : '',
      timeOfDay: day % 4 === 0 ? 'evening' : 'morning',
      warmupDone: completed !== 'No' && !isSundayRest,
      cooldownDone: completed === 'Yes' && !isSundayRest,
      spotHiitUsed: day === 19,
      setCompletions: {},
      selectedCoreFinishers:
        day % 7 === 2 || day % 7 === 4 || day % 7 === 0
          ? ['core-bank-plank-side-plank-rotation', 'core-bank-dead-bug']
          : [],
      updatedAt: now,
    });
  }

  const demoMeasurements: MeasurementEntry[] = [
    {
      checkpointId: 'day-0',
      dayOffset: 0,
      weightKg: 87.0,
      chestCm: 104.5,
      waistCm: 96.0,
      hipsCm: 103.0,
      rightArmCm: 34.5,
      leftArmCm: 34.2,
      rightThighCm: 60.5,
      leftThighCm: 60.2,
      photosTaken: 'Yes',
      updatedAt: now,
    },
    {
      checkpointId: 'day-14',
      dayOffset: 14,
      weightKg: 85.8,
      chestCm: 103.8,
      waistCm: 94.5,
      hipsCm: 102.2,
      rightArmCm: 34.6,
      leftArmCm: 34.4,
      rightThighCm: 60.2,
      leftThighCm: 60.0,
      photosTaken: 'Yes',
      updatedAt: now,
    },
    {
      checkpointId: 'day-28',
      dayOffset: 28,
      weightKg: 84.5,
      chestCm: 103.2,
      waistCm: 92.8,
      hipsCm: 101.4,
      rightArmCm: 34.9,
      leftArmCm: 34.7,
      rightThighCm: 60.4,
      leftThighCm: 60.2,
      photosTaken: 'Yes',
      updatedAt: now,
    },
    {
      checkpointId: 'day-42',
      dayOffset: 42,
      weightKg: 83.4,
      chestCm: 102.8,
      waistCm: 91.2,
      hipsCm: 100.6,
      rightArmCm: 35.2,
      leftArmCm: 35.0,
      rightThighCm: 60.8,
      leftThighCm: 60.6,
      photosTaken: 'Yes',
      updatedAt: now,
    },
    ...PROGRAM_DATA.measurementCheckpoints.slice(4).map((cp) =>
      createEmptyMeasurement(cp.id, cp.dayOffset)
    ),
  ];

  await db.transaction('rw', db.dailyLogs, db.measurements, db.settings, async () => {
    await db.dailyLogs.clear();
    await db.dailyLogs.bulkPut(demoLogs);
    await db.measurements.bulkPut(demoMeasurements);
    const current = (await db.settings.get('default')) ?? createDefaultSettings();
    await db.settings.put({
      ...current,
      isDemoDataLoaded: true,
      updatedAt: now,
    });
  });
}

export async function clearAllUserData(preserveSettings = true): Promise<void> {
  const current = await db.settings.get('default');
  await db.transaction('rw', db.dailyLogs, db.measurements, db.photos, db.settings, async () => {
    await db.dailyLogs.clear();
    await db.photos.clear();
    await db.measurements.clear();
    const emptyMeas = PROGRAM_DATA.measurementCheckpoints.map((cp) =>
      createEmptyMeasurement(cp.id, cp.dayOffset)
    );
    await db.measurements.bulkPut(emptyMeas);
    if (preserveSettings && current) {
      await db.settings.put({
        ...current,
        isDemoDataLoaded: false,
        updatedAt: new Date().toISOString(),
      });
    } else {
      await db.settings.put(createDefaultSettings());
    }
  });
}

/**
 * Compresses an image file client-side into a compact JPEG DataURL for local IndexedDB storage.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.78
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ dataUrl, width, height });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
