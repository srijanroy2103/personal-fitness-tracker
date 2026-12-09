import React, { useRef, useState } from 'react';
import {
  Calendar,
  Cloud,
  Database,
  Download,
  FileSpreadsheet,
  Monitor,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { Card } from '../components/UiPrimitives';
import { useProgram } from '../context/ProgramContext';
import { useTheme } from '../context/ThemeContext';
import { PROGRAM_DATA } from '../data/programData';
import {
  buildJsonBackup,
  downloadJsonFile,
  exportTrackerToXlsx,
} from '../services/exportImport';
import {
  getSupabaseSyncStatus,
  pullStateFromSupabase,
  pushStateToSupabase,
} from '../services/supabaseSync';
import type { ThemeMode } from '../types/program';
import {
  addCalendarDays,
  formatDisplayDate,
  getLocalTodayIso,
  getProgramStatusToday,
} from '../utils/calculations';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    calendar,
    dailyLogs,
    logsByDay,
    measurements,
    measurementsMap,
    photos,
    updateSettings,
    loadDemoData,
    clearAllData,
    importBackupJson,
  } = useProgram();
  const { theme } = useTheme();

  const [draftStartDate, setDraftStartDate] = useState(settings.startDate);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [cloudProfileId, setCloudProfileId] = useState('srijan-primary');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const previewEndDate = addCalendarDays(draftStartDate, 97);
  const previewDay98Checkpoint = addCalendarDays(draftStartDate, 98);
  const previewStatus = getProgramStatusToday(draftStartDate, getLocalTodayIso());
  const startDateDirty = draftStartDate !== settings.startDate;
  const supabaseStatus = getSupabaseSyncStatus();

  const handleApplyStartDate = async () => {
    await updateSettings({ startDate: draftStartDate });
    setStatusMessage({
      type: 'success',
      text: `Program Start Date updated to ${formatDisplayDate(draftStartDate, 'medium')}. All 98 calendar days and 8 checkpoints recalculated (existing logs preserved).`,
    });
  };

  const handleSetStartDateToday = () => {
    setDraftStartDate(getLocalTodayIso());
  };

  const handleExportJson = () => {
    const payload = buildJsonBackup({ settings, dailyLogs, measurements, photos });
    downloadJsonFile(payload);
    setStatusMessage({ type: 'success', text: 'JSON backup downloaded.' });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackupJson(text);
      setStatusMessage({
        type: 'success',
        text: 'Backup JSON validated and restored cleanly to IndexedDB.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to import JSON backup.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleExportXlsx = () => {
    exportTrackerToXlsx({ settings, calendar, logsByDay, measurementsMap });
    setStatusMessage({ type: 'success', text: 'Excel (.xlsx) export generated.' });
  };

  const handleLoadDemo = async () => {
    await loadDemoData();
    setStatusMessage({
      type: 'success',
      text: 'Loaded 42 days (Weeks 1–6) of sample demo workouts & 4 measurement checkpoints.',
    });
  };

  const handleClearData = async () => {
    await clearAllData();
    setConfirmClear(false);
    setStatusMessage({
      type: 'success',
      text: 'All logged entries, measurements, and progress photos cleared.',
    });
  };

  const handleCloudPush = async () => {
    const res = await pushStateToSupabase({
      profileId: cloudProfileId,
      settings,
      dailyLogs,
      measurements,
    });
    setStatusMessage({ type: res.ok ? 'success' : 'error', text: res.message });
  };

  const handleCloudPull = async () => {
    const res = await pullStateFromSupabase(cloudProfileId);
    if (!res.ok) {
      setStatusMessage({ type: 'error', text: res.message });
      return;
    }
    if (res.settings) {
      await updateSettings(res.settings);
    }
    setStatusMessage({ type: 'success', text: res.message });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Settings & Program Setup
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Configure your dynamic 98-day Start Date, profile goals, Intelligent Theme mode, and data
          portability.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border px-4 py-3 text-xs font-semibold"
          style={
            statusMessage.type === 'success'
              ? {
                  backgroundColor: 'var(--status-yes-bg)',
                  color: 'var(--status-yes-fg)',
                  borderColor: 'var(--status-yes-border)',
                }
              : {
                  backgroundColor: 'var(--status-no-bg)',
                  color: 'var(--status-no-fg)',
                  borderColor: 'var(--status-no-border)',
                }
          }
        >
          {statusMessage.text}
        </div>
      )}

      {/* Program Start Date Engine */}
      <Card className="p-5">
        <div className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
          <Calendar className="h-4 w-4 text-[var(--accent-primary)]" />
          Program Start Date (Dynamic 98-Day Engine)
        </div>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Workbook default: {PROGRAM_DATA.profile.defaultStartDate}. Changing this recalculates all
          98 calendar dates, phases, and 8 measurement checkpoints without deleting logged entries.
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="block text-xs font-semibold text-[var(--text-muted)]">
            Start Date
            <input
              type="date"
              aria-label="Program Start Date"
              value={draftStartDate}
              onChange={(e) => setDraftStartDate(e.target.value)}
              className="tabular-nums mt-1.5 block rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm font-bold text-[var(--text-primary)]"
            />
          </label>
          <button
            type="button"
            onClick={handleSetStartDateToday}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            Set to Today
          </button>
          <button
            type="button"
            onClick={() => void handleApplyStartDate()}
            disabled={!startDateDirty}
            className="rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-bold text-[var(--accent-primary-fg)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
          >
            Apply Start Date
          </button>
        </div>

        <div className="tabular-nums mt-4 grid grid-cols-1 gap-2.5 rounded-xl bg-[var(--bg-elevated)] p-3.5 text-xs sm:grid-cols-3">
          <div>
            <span className="text-[var(--text-muted)]">Day 98 End Date:</span>
            <div className="font-bold text-[var(--text-primary)]">
              {formatDisplayDate(previewEndDate, 'medium')}
            </div>
          </div>
          <div>
            <span className="text-[var(--text-muted)]">Final Measurement (Offset +98):</span>
            <div className="font-bold text-[var(--text-primary)]">
              {formatDisplayDate(previewDay98Checkpoint, 'medium')}
            </div>
          </div>
          <div>
            <span className="text-[var(--text-muted)]">Status Today:</span>
            <div className="font-bold text-[var(--accent-primary)]">{previewStatus.label}</div>
          </div>
        </div>
      </Card>

      {/* Profile Targets & Theme Switcher */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Profile & Daily Targets</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[var(--text-muted)]">
              Starting Weight (kg)
              <input
                type="number"
                step="0.5"
                value={settings.startingWeightKg}
                onChange={(e) =>
                  void updateSettings({ startingWeightKg: Number(e.target.value) || 87 })
                }
                className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-bold text-[var(--text-primary)]"
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--text-muted)]">
              Target Weight (kg)
              <input
                type="number"
                step="0.5"
                value={settings.targetWeightKg}
                onChange={(e) =>
                  void updateSettings({ targetWeightKg: Number(e.target.value) || 78 })
                }
                className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-bold text-[var(--text-primary)]"
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--text-muted)]">
              Daily Water Goal (L)
              <input
                type="number"
                step="0.25"
                value={settings.dailyWaterGoalL}
                onChange={(e) =>
                  void updateSettings({ dailyWaterGoalL: Number(e.target.value) || 3 })
                }
                className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-bold text-[var(--text-primary)]"
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--text-muted)]">
              Sleep Goal (hrs)
              <input
                type="number"
                step="0.5"
                value={settings.sleepGoalHrs}
                onChange={(e) =>
                  void updateSettings({ sleepGoalHrs: Number(e.target.value) || 7.5 })
                }
                className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-bold text-[var(--text-primary)]"
              />
            </label>
          </div>

          <div className="mt-4">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              Default Workout Window
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(['morning', 'evening'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => void updateSettings({ preferredTime: t })}
                  className={`rounded-xl border py-2 text-xs font-bold capitalize ${
                    settings.preferredTime === t
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-fg)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Intelligent Dark Mode
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              WCAG 2.1 AA contrast-calibrated tokens across all surfaces, badges, and Recharts
              visualizations.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(
                [
                  { mode: 'light' as ThemeMode, label: 'Light', icon: Sun },
                  { mode: 'dark' as ThemeMode, label: 'Dark', icon: Moon },
                  { mode: 'system' as ThemeMode, label: 'System', icon: Monitor },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => void updateSettings({ theme: opt.mode })}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-fg)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
            <div>
              <strong>Profile:</strong> {PROGRAM_DATA.profile.ageGender} ·{' '}
              {PROGRAM_DATA.profile.location}
            </div>
            <div className="mt-0.5">
              <strong>Equipment:</strong> {PROGRAM_DATA.profile.equipment}
            </div>
            <div className="mt-0.5">
              <strong>Work Window:</strong> {PROGRAM_DATA.profile.occupationWindow}
            </div>
          </div>
        </Card>
      </div>

      {/* Data Management & Exports */}
      <Card className="p-5">
        <div className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
          <Database className="h-4 w-4 text-[var(--accent-primary)]" />
          Data Portability & Demo Testing
        </div>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          100% offline-first IndexedDB storage. Export clean backups or Excel workbooks anytime.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Download className="h-4 w-4 text-[var(--accent-primary)]" />
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Upload className="h-4 w-4 text-[var(--accent-primary)]" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleImportJson(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleExportXlsx}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-primary-fg)] hover:bg-[var(--accent-primary-hover)]"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export .xlsx Workbook
          </button>

          <button
            type="button"
            onClick={() => void handleLoadDemo()}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <RefreshCw className="h-4 w-4 text-[var(--chart-series-2)]" />
            Load Sample Demo Data
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--status-no-border)] bg-[var(--status-no-bg)] px-4 py-2 text-xs font-bold text-[var(--status-no-fg)]"
            >
              <Trash2 className="h-4 w-4" />
              Clear Demo / All Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleClearData()}
                className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white"
              >
                Confirm Clear Everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </Card>

      {/* Optional Supabase Free Tier Sync */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <Cloud className="h-4 w-4 text-[var(--accent-primary)]" />
            Optional Cloud Sync (Supabase Free Tier)
          </div>
          <span
            className="rounded-full px-3 py-1 text-xs font-bold"
            style={
              supabaseStatus.configured
                ? {
                    backgroundColor: 'var(--status-yes-bg)',
                    color: 'var(--status-yes-fg)',
                  }
                : {
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                  }
            }
          >
            {supabaseStatus.configured
              ? 'Supabase Configured'
              : 'Local-Only Mode (IndexedDB)'}
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          To enable free cross-device sync, create a free Supabase project, execute{' '}
          <code className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono">
            supabase/schema.sql
          </code>
          , and add{' '}
          <code className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono">
            VITE_SUPABASE_URL
          </code>{' '}
          and{' '}
          <code className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          (see <code className="font-mono">.env.example</code>).
        </p>

        {supabaseStatus.configured && (
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={cloudProfileId}
              onChange={(e) => setCloudProfileId(e.target.value)}
              placeholder="Profile ID"
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold"
            />
            <button
              type="button"
              onClick={() => void handleCloudPush()}
              className="rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-bold text-[var(--accent-primary-fg)]"
            >
              Push to Cloud
            </button>
            <button
              type="button"
              onClick={() => void handleCloudPull()}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-bold"
            >
              Pull from Cloud
            </button>
          </div>
        )}
      </Card>
    </div>
  );
};
