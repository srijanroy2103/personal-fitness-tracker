import type { DailyLogEntry, MeasurementEntry, UserSettings } from '../types/program';

export interface SupabaseSyncStatus {
  configured: boolean;
  mode: 'local-only' | 'supabase-ready';
  url?: string;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

/**
 * Returns whether optional Supabase Free Tier environment variables are configured.
 * When unconfigured, the app runs seamlessly in 100% Local-Only IndexedDB mode.
 */
export function getSupabaseSyncStatus(): SupabaseSyncStatus {
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    return {
      configured: true,
      mode: 'supabase-ready',
      url: SUPABASE_URL,
    };
  }
  return {
    configured: false,
    mode: 'local-only',
  };
}

function getHeaders(): HeadersInit {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates',
  };
}

export interface SyncResult {
  ok: boolean;
  message: string;
  syncedAt?: string;
}

/**
 * Pushes local IndexedDB state to Supabase Postgres tables (profile_settings, daily_logs, measurements).
 * Safe no-op with helpful status when Supabase credentials are not configured.
 */
export async function pushStateToSupabase(params: {
  profileId: string;
  settings: UserSettings;
  dailyLogs: DailyLogEntry[];
  measurements: MeasurementEntry[];
}): Promise<SyncResult> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return {
      ok: false,
      message: 'Local-Only mode active (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set).',
    };
  }

  const base = SUPABASE_URL.replace(/\/+$/, '');
  const now = new Date().toISOString();

  try {
    const settingsRes = await fetch(`${base}/rest/v1/fitness_settings`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        profile_id: params.profileId,
        start_date: params.settings.startDate,
        starting_weight_kg: params.settings.startingWeightKg,
        target_weight_kg: params.settings.targetWeightKg,
        daily_water_goal_l: params.settings.dailyWaterGoalL,
        sleep_goal_hrs: params.settings.sleepGoalHrs,
        preferred_time: params.settings.preferredTime,
        updated_at: now,
      }),
    });
    if (!settingsRes.ok) {
      throw new Error(`Settings sync failed (${settingsRes.status})`);
    }

    if (params.dailyLogs.length > 0) {
      const logsPayload = params.dailyLogs.map((l) => ({
        profile_id: params.profileId,
        day: l.day,
        payload: l,
        updated_at: l.updatedAt || now,
      }));
      const logsRes = await fetch(`${base}/rest/v1/fitness_daily_logs`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(logsPayload),
      });
      if (!logsRes.ok) {
        throw new Error(`Daily logs sync failed (${logsRes.status})`);
      }
    }

    if (params.measurements.length > 0) {
      const measPayload = params.measurements.map((m) => ({
        profile_id: params.profileId,
        checkpoint_id: m.checkpointId,
        payload: m,
        updated_at: m.updatedAt || now,
      }));
      const measRes = await fetch(`${base}/rest/v1/fitness_measurements`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(measPayload),
      });
      if (!measRes.ok) {
        throw new Error(`Measurements sync failed (${measRes.status})`);
      }
    }

    return {
      ok: true,
      message: `Synced ${params.dailyLogs.length} daily logs & ${params.measurements.length} checkpoints.`,
      syncedAt: now,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Cloud sync request failed.',
    };
  }
}

/**
 * Pulls state from Supabase Free Tier tables for the given profile ID.
 */
export async function pullStateFromSupabase(profileId: string): Promise<{
  ok: boolean;
  message: string;
  settings?: Partial<UserSettings>;
  dailyLogs?: DailyLogEntry[];
  measurements?: MeasurementEntry[];
}> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return {
      ok: false,
      message: 'Local-Only mode active (Supabase env vars not configured).',
    };
  }

  const base = SUPABASE_URL.replace(/\/+$/, '');
  const encodedId = encodeURIComponent(profileId);

  try {
    const [sRes, lRes, mRes] = await Promise.all([
      fetch(`${base}/rest/v1/fitness_settings?profile_id=eq.${encodedId}&select=*`, {
        headers: getHeaders(),
      }),
      fetch(`${base}/rest/v1/fitness_daily_logs?profile_id=eq.${encodedId}&select=*`, {
        headers: getHeaders(),
      }),
      fetch(`${base}/rest/v1/fitness_measurements?profile_id=eq.${encodedId}&select=*`, {
        headers: getHeaders(),
      }),
    ]);

    if (!sRes.ok || !lRes.ok || !mRes.ok) {
      throw new Error('Failed to fetch records from Supabase.');
    }

    const sRows = (await sRes.json()) as Array<Record<string, unknown>>;
    const lRows = (await lRes.json()) as Array<{ payload: DailyLogEntry }>;
    const mRows = (await mRes.json()) as Array<{ payload: MeasurementEntry }>;

    const first = sRows[0];
    const settings: Partial<UserSettings> | undefined = first
      ? {
          startDate: String(first.start_date),
          startingWeightKg: Number(first.starting_weight_kg),
          targetWeightKg: Number(first.target_weight_kg),
          dailyWaterGoalL: Number(first.daily_water_goal_l),
          sleepGoalHrs: Number(first.sleep_goal_hrs),
          preferredTime: first.preferred_time === 'evening' ? 'evening' : 'morning',
        }
      : undefined;

    return {
      ok: true,
      message: `Pulled ${lRows.length} logs and ${mRows.length} checkpoints from Supabase.`,
      settings,
      dailyLogs: lRows.map((r) => r.payload),
      measurements: mRows.map((r) => r.payload),
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Cloud pull failed.',
    };
  }
}
