import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Info,
  Lock,
  Moon,
  Scale,
  Sparkles,
  Sun,
  Timer,
  Zap,
} from 'lucide-react';
import { Card, PhaseBadge, StatusBadge } from '../components/UiPrimitives';
import { useProgram } from '../context/ProgramContext';
import { PROGRAM_DATA } from '../data/programData';
import { createEmptyDailyLog } from '../db/database';
import type { CompletionStatus, StrengthExerciseTemplate } from '../types/program';
import {
  computeStreaks,
  formatDisplayDate,
  getWeekSpotHiitUsage,
} from '../utils/calculations';

export const TodayPage: React.FC = () => {
  const {
    calendar,
    logsByDay,
    weeklySummaries,
    overallSummary,
    dashboardMetrics,
    settings,
    updateDailyLog,
    openExerciseCue,
    startRestTimer,
    startHiitTimer,
  } = useProgram();

  const defaultDay = dashboardMetrics.programStatus.activeViewDay;
  const [selectedDay, setSelectedDay] = useState<number>(defaultDay);
  const [warmupExpanded, setWarmupExpanded] = useState(false);
  const [cooldownExpanded, setCooldownExpanded] = useState(false);

  const calDay = calendar[selectedDay - 1] ?? calendar[0];
  const dayLog = logsByDay.get(calDay.day) ?? createEmptyDailyLog(calDay.day);

  const activeTimeOfDay = dayLog.timeOfDay ?? settings.preferredTime;
  const splitRow = PROGRAM_DATA.weeklySplit.find((r) => r.day === calDay.weekday)!;
  const weekSummary = weeklySummaries[calDay.week - 1];
  const runPlanWeek = PROGRAM_DATA.runningPlan[calDay.week - 1];

  const { currentStreak } = useMemo(
    () => computeStreaks(calendar, logsByDay),
    [calendar, logsByDay]
  );

  const hiitUsage = useMemo(
    () => getWeekSpotHiitUsage(calendar, logsByDay, calDay.day),
    [calendar, logsByDay, calDay.day]
  );

  const strengthList: StrengthExerciseTemplate[] = useMemo(() => {
    if (calDay.category === 'strength-full') return PROGRAM_DATA.strengthTemplates.monday;
    if (calDay.category === 'strength-upper') return PROGRAM_DATA.strengthTemplates.wednesday;
    if (calDay.category === 'strength-lower') return PROGRAM_DATA.strengthTemplates.friday;
    return [];
  }, [calDay.category]);

  const isStrengthDay = strengthList.length > 0;
  const isRunningDay =
    calDay.category === 'running-intervals' ||
    calDay.category === 'running-tempo' ||
    calDay.category === 'running-long';

  const handleSetCompletionToggle = (exerciseId: string, setIndex: number, totalSets: number) => {
    const existing = dayLog.setCompletions[exerciseId] ?? Array(totalSets).fill(false);
    const next = Array.from({ length: totalSets }, (_, idx) =>
      idx === setIndex ? !existing[idx] : Boolean(existing[idx])
    );
    void updateDailyLog(calDay.day, {
      setCompletions: {
        ...dayLog.setCompletions,
        [exerciseId]: next,
      },
    });
  };

  const handleToggleCoreFinisher = (coreId: string) => {
    const current = dayLog.selectedCoreFinishers ?? [];
    let next: string[];
    if (current.includes(coreId)) {
      next = current.filter((id) => id !== coreId);
    } else if (current.length >= 2) {
      next = [current[1], coreId];
    } else {
      next = [...current, coreId];
    }
    void updateDailyLog(calDay.day, { selectedCoreFinishers: next });
  };

  const handleStatusClick = (status: CompletionStatus) => {
    const nextStatus = dayLog.completed === status ? null : status;
    const patch: Partial<typeof dayLog> = { completed: nextStatus };
    // Smart convenience: prefill duration if blank when marking Yes
    if (nextStatus === 'Yes' && dayLog.durationMin === null) {
      patch.durationMin = isStrengthDay ? 42 : isRunningDay ? 30 : 15;
    }
    void updateDailyLog(calDay.day, patch);
  };

  const handleAddWater = (delta: number) => {
    const current = dayLog.waterL ?? 0;
    const updated = Number(Math.max(0, current + delta).toFixed(2));
    void updateDailyLog(calDay.day, { waterL: updated });
  };

  const runningPrescription =
    calDay.category === 'running-intervals'
      ? runPlanWeek.tuesdayIntervals
      : calDay.category === 'running-tempo'
      ? runPlanWeek.thursdayTempo
      : runPlanWeek.saturdayLongRun;

  const warmupItem = PROGRAM_DATA.exerciseLibrary.find((e) => e.id === 'warm-up-routine');
  const cooldownItem = PROGRAM_DATA.exerciseLibrary.find((e) => e.id === 'cool-down-stretch');
  const longestRunPct = Math.min(100, Math.round((dashboardMetrics.longestRunKm / 10) * 100));

  return (
    <div className="space-y-6">
      {/* Dynamic Hero Card */}
      <Card className="overflow-hidden p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft-bg)] px-3 py-1 text-xs font-bold text-[var(--accent-soft-fg)] tabular-nums">
                <Flame className="h-3.5 w-3.5" />
                Day {calDay.day} of 98 · Wk {calDay.week}
              </span>
              <PhaseBadge phase={calDay.phase} />
              <StatusBadge
                status={dayLog.completed}
                isRestDay={calDay.category === 'rest'}
              />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {calDay.workoutType}
            </h1>
            <p className="text-sm font-medium text-[var(--text-muted)]">
              {formatDisplayDate(calDay.date, 'medium')} ({calDay.weekday}) · Target Duration:{' '}
              <span className="font-semibold text-[var(--text-secondary)]">
                {splitRow.duration}
              </span>
            </p>
          </div>

          {/* Day Navigator */}
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
              <button
                type="button"
                onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                disabled={selectedDay <= 1}
                aria-label="Previous day"
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <select
                aria-label="Select program day"
                value={selectedDay}
                onChange={(e) => setSelectedDay(Number(e.target.value))}
                className="tabular-nums rounded-lg bg-transparent px-2 py-1 text-xs font-bold text-[var(--text-primary)] focus:outline-none"
              >
                {calendar.map((c) => (
                  <option
                    key={c.day}
                    value={c.day}
                    className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  >
                    Day {c.day} · {formatDisplayDate(c.date, 'short')}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSelectedDay((d) => Math.min(98, d + 1))}
                disabled={selectedDay >= 98}
                aria-label="Next day"
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            {selectedDay !== defaultDay && (
              <button
                type="button"
                onClick={() => setSelectedDay(defaultDay)}
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Jump to Active Day ({dashboardMetrics.programStatus.label})
              </button>
            )}
          </div>
        </div>

        {/* Program status banner if upcoming or complete */}
        {dashboardMetrics.programStatus.state !== 'active' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <span className="flex items-center gap-2 font-medium">
              <Info className="h-4 w-4 text-[var(--accent-primary)]" />
              Calendar Status: <strong>{dashboardMetrics.programStatus.label}</strong> (Start Date:{' '}
              {formatDisplayDate(settings.startDate, 'medium')}). Viewing Day {calDay.day}.
            </span>
          </div>
        )}

        {/* Morning vs Evening Option Toggle */}
        <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Session Timing Window
            </div>
            <div className="inline-flex rounded-lg bg-[var(--bg-surface)] p-0.5 border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => void updateDailyLog(calDay.day, { timeOfDay: 'morning' })}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  activeTimeOfDay === 'morning'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Morning (Primary)
              </button>
              <button
                type="button"
                onClick={() => void updateDailyLog(calDay.day, { timeOfDay: 'evening' })}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  activeTimeOfDay === 'evening'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Evening (Alternate)
              </button>
            </div>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {activeTimeOfDay === 'morning' ? splitRow.morningOption : splitRow.eveningOption}
          </p>
        </div>
      </Card>

      {/* Live Mini-KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-[var(--chart-series-3)]" />
          </div>
          <div className="tabular-nums mt-1.5 text-2xl font-extrabold text-[var(--text-primary)]">
            {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
          </div>
          <div className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
            Best: {dashboardMetrics.bestStreak} days
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Week {calDay.week} Adherence</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <div className="tabular-nums mt-1.5 text-2xl font-extrabold text-[var(--text-primary)]">
            {weekSummary.adherencePct.toFixed(0)}%
          </div>
          <div className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
            {weekSummary.workoutsDone} / 6 sessions
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Total Distance Run</span>
            <Footprints className="h-4 w-4 text-[var(--chart-series-2)]" />
          </div>
          <div className="tabular-nums mt-1.5 text-2xl font-extrabold text-[var(--text-primary)]">
            {overallSummary.totalRunDistKm.toFixed(1)} km
          </div>
          <div className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
            Wk {calDay.week}: {weekSummary.totalRunDistKm.toFixed(1)} / {weekSummary.targetRunKm} km
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>10K Goal Progress</span>
            <Sparkles className="h-4 w-4 text-[var(--chart-series-4)]" />
          </div>
          <div className="tabular-nums mt-1.5 text-2xl font-extrabold text-[var(--text-primary)]">
            {dashboardMetrics.longestRunKm.toFixed(1)} / 10 km
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
              style={{ width: `${longestRunPct}%` }}
            />
          </div>
        </Card>
      </div>

      {/* Quick-Log Action Bar */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Daily Quick Log · Day {calDay.day}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Auto-saved locally to IndexedDB. Updates Weekly Summary & Dashboard instantly.
            </p>
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="Workout completion">
            {(['Yes', 'Partial', 'No'] as CompletionStatus[]).map((status) => {
              const active = dayLog.completed === status;
              const styleMap: Record<CompletionStatus, React.CSSProperties> = {
                Yes: active
                  ? {
                      backgroundColor: 'var(--status-yes-bg)',
                      color: 'var(--status-yes-fg)',
                      borderColor: 'var(--status-yes-border)',
                    }
                  : {},
                Partial: active
                  ? {
                      backgroundColor: 'var(--status-partial-bg)',
                      color: 'var(--status-partial-fg)',
                      borderColor: 'var(--status-partial-border)',
                    }
                  : {},
                No: active
                  ? {
                      backgroundColor: 'var(--status-no-bg)',
                      color: 'var(--status-no-fg)',
                      borderColor: 'var(--status-no-border)',
                    }
                  : {},
              };
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleStatusClick(status)}
                  style={styleMap[status]}
                  className={`rounded-xl border px-4 py-2 text-xs font-bold transition-all ${
                    active
                      ? 'shadow-xs'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <label className="block">
            <span className="flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)]">
              <Clock className="h-3.5 w-3.5" /> Duration (min)
            </span>
            <input
              type="number"
              min={0}
              max={300}
              placeholder="40"
              value={dayLog.durationMin ?? ''}
              onChange={(e) =>
                void updateDailyLog(calDay.day, {
                  durationMin: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="tabular-nums mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)]">
              <Footprints className="h-3.5 w-3.5" /> Run Dist (km)
            </span>
            <input
              type="number"
              min={0}
              max={50}
              step="0.1"
              placeholder="0.0"
              value={dayLog.runDistKm ?? ''}
              onChange={(e) =>
                void updateDailyLog(calDay.day, {
                  runDistKm: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="tabular-nums mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)]">
              <Moon className="h-3.5 w-3.5" /> Sleep (hrs)
            </span>
            <input
              type="number"
              min={0}
              max={16}
              step="0.1"
              placeholder="7.5"
              value={dayLog.sleepHrs ?? ''}
              onChange={(e) =>
                void updateDailyLog(calDay.day, {
                  sleepHrs: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="tabular-nums mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)]">
              <Scale className="h-3.5 w-3.5" /> Weight (kg)
            </span>
            <input
              type="number"
              min={30}
              max={250}
              step="0.1"
              placeholder="87.0"
              value={dayLog.weightKg ?? ''}
              onChange={(e) =>
                void updateDailyLog(calDay.day, {
                  weightKg: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="tabular-nums mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </label>

          <div className="block">
            <span className="flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)]">
              <Droplets className="h-3.5 w-3.5" /> Water (L)
            </span>
            <div className="mt-1.5 flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                max={12}
                step="0.25"
                placeholder="3.0"
                value={dayLog.waterL ?? ''}
                onChange={(e) =>
                  void updateDailyLog(calDay.day, {
                    waterL: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className="tabular-nums w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-2 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddWater(0.25)}
                className="tabular-nums shrink-0 rounded-xl bg-[var(--accent-soft-bg)] px-2.5 py-2 text-xs font-bold text-[var(--accent-soft-fg)] hover:opacity-90"
                title="Add 0.25 L water"
              >
                +0.25L
              </button>
            </div>
          </div>

          <div className="block">
            <span className="flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)]">
              <Zap className="h-3.5 w-3.5" /> Energy (1–5)
            </span>
            <div className="mt-1.5 grid grid-cols-5 gap-1">
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() =>
                    void updateDailyLog(calDay.day, {
                      energy: dayLog.energy === lvl ? null : lvl,
                    })
                  }
                  className={`tabular-nums rounded-lg border py-2 text-xs font-bold transition-colors ${
                    dayLog.energy === lvl
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3">
          <input
            type="text"
            placeholder="Session notes (how legs/chest felt, pace notes, Bengaluru weather, etc.)..."
            value={dayLog.notes}
            onChange={(e) => void updateDailyLog(calDay.day, { notes: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </Card>

      {/* Warm-up & Cool-down Collapsible Checklists */}
      {calDay.category !== 'rest' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Card className="p-4">
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={dayLog.warmupDone}
                  onChange={(e) =>
                    void updateDailyLog(calDay.day, { warmupDone: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-[var(--accent-primary)]"
                />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  5-Min Warm-Up Routine
                </span>
              </label>
              <button
                type="button"
                onClick={() => setWarmupExpanded((v) => !v)}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              >
                {warmupExpanded ? 'Hide' : 'Checklist'}
                {warmupExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            {warmupExpanded && warmupItem && (
              <div className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                <p>{warmupItem.formCue}</p>
                <p className="font-medium text-[var(--status-no-fg)]">
                  Avoid: {warmupItem.commonMistake}
                </p>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={dayLog.cooldownDone}
                  onChange={(e) =>
                    void updateDailyLog(calDay.day, { cooldownDone: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-[var(--accent-primary)]"
                />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  5-Min Cool-Down Stretch
                </span>
              </label>
              <button
                type="button"
                onClick={() => setCooldownExpanded((v) => !v)}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              >
                {cooldownExpanded ? 'Hide' : 'Checklist'}
                {cooldownExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            {cooldownExpanded && cooldownItem && (
              <div className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                <p>{cooldownItem.formCue}</p>
                <p className="font-medium text-[var(--status-no-fg)]">
                  Avoid: {cooldownItem.commonMistake}
                </p>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Strength Day Interactive Workout Cards */}
      {isStrengthDay && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
              <Dumbbell className="h-5 w-5 text-[var(--accent-primary)]" />
              Today&apos;s Strength Session · Phase {calDay.phase} Prescription
            </h2>
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Tap sets as you complete them · Rest timer ready per exercise
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {strengthList.map((ex) => {
              const rx = ex.phases[calDay.phase];
              const completedArr =
                dayLog.setCompletions[ex.id] ?? Array(rx.sets).fill(false);

              if (rx.isSkipped) {
                return (
                  <Card
                    key={ex.id}
                    className="border-dashed bg-[var(--bg-elevated)]/60 p-4 opacity-90"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-muted)]">
                          <Lock className="h-3 w-3" /> Unlocks in Phase 3 (Wk 7+)
                        </span>
                        <h3 className="mt-2 text-sm font-bold text-[var(--text-primary)]">
                          {ex.name}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {rx.rawText} · {ex.progressionTechnique}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openExerciseCue(ex.libraryExerciseId)}
                        className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        Form Cue
                      </button>
                    </div>
                  </Card>
                );
              }

              const doneCount = completedArr.filter(Boolean).length;

              return (
                <Card key={ex.id} className="flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-[var(--accent-primary)]">
                            {ex.targetArea}
                          </span>
                          {ex.isFinisher && (
                            <span className="rounded-full bg-[var(--accent-soft-bg)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-soft-fg)]">
                              Finisher
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-base font-bold text-[var(--text-primary)]">
                          {ex.name}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => openExerciseCue(ex.libraryExerciseId)}
                        className="shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        Form Cue
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="tabular-nums rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 font-bold text-[var(--text-primary)]">
                        {rx.sets} × {rx.repsOrHold}
                      </span>
                      {rx.restSeconds && (
                        <button
                          type="button"
                          onClick={() =>
                            startRestTimer(rx.restSeconds!, `${ex.name.split('(')[0].trim()} Rest`)
                          }
                          className="tabular-nums inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft-bg)] px-2.5 py-1 font-bold text-[var(--accent-soft-fg)] hover:opacity-90"
                        >
                          <Timer className="h-3.5 w-3.5" />
                          {rx.restSeconds}s rest
                        </button>
                      )}
                      {rx.notes.map((n, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Per-set checkboxes */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from({ length: rx.sets }, (_, setIdx) => {
                        const checked = Boolean(completedArr[setIdx]);
                        return (
                          <button
                            key={setIdx}
                            type="button"
                            onClick={() => handleSetCompletionToggle(ex.id, setIdx, rx.sets)}
                            aria-pressed={checked}
                            className={`tabular-nums rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                              checked
                                ? 'border-[var(--status-yes-border)] bg-[var(--status-yes-bg)] text-[var(--status-yes-fg)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                            }`}
                          >
                            {checked ? `✓ S${setIdx + 1}` : `S${setIdx + 1}`}
                          </button>
                        );
                      })}
                    </div>
                    <span className="tabular-nums text-xs font-semibold text-[var(--text-muted)]">
                      {doneCount}/{rx.sets}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Core Finisher Picker (choose 2 from Core Bank) */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Core Finisher Picker (Choose 2 from Core Bank)
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {PROGRAM_DATA.coreFinisherNote}
                </p>
              </div>
              <span className="tabular-nums rounded-full bg-[var(--accent-soft-bg)] px-3 py-1 text-xs font-bold text-[var(--accent-soft-fg)]">
                {(dayLog.selectedCoreFinishers ?? []).length} / 2 Selected
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PROGRAM_DATA.strengthTemplates.coreBank.map((coreEx) => {
                const selected = (dayLog.selectedCoreFinishers ?? []).includes(coreEx.id);
                const rx = coreEx.phases[calDay.phase];
                const completedArr =
                  dayLog.setCompletions[coreEx.id] ?? Array(rx.sets).fill(false);

                return (
                  <div
                    key={coreEx.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleCoreFinisher(coreEx.id)}
                        className="text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] font-bold ${
                              selected
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                                : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                            }`}
                          >
                            {selected ? '✓' : ''}
                          </span>
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            {coreEx.name}
                          </span>
                        </div>
                        <div className="tabular-nums mt-1 pl-6 text-xs text-[var(--text-muted)]">
                          {rx.sets} × {rx.repsOrHold} · {rx.restSeconds}s rest
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => openExerciseCue(coreEx.libraryExerciseId)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)]"
                      >
                        Cue
                      </button>
                    </div>

                    {selected && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                        {Array.from({ length: rx.sets }, (_, setIdx) => {
                          const checked = Boolean(completedArr[setIdx]);
                          return (
                            <button
                              key={setIdx}
                              type="button"
                              onClick={() =>
                                handleSetCompletionToggle(coreEx.id, setIdx, rx.sets)
                              }
                              className={`tabular-nums rounded-md border px-2.5 py-1 text-xs font-bold ${
                                checked
                                  ? 'border-[var(--status-yes-border)] bg-[var(--status-yes-bg)] text-[var(--status-yes-fg)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {checked ? `✓ S${setIdx + 1}` : `S${setIdx + 1}`}
                            </button>
                          );
                        })}
                        {rx.restSeconds && (
                          <button
                            type="button"
                            onClick={() => startRestTimer(rx.restSeconds!, `${coreEx.name} Rest`)}
                            className="ml-auto text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                          >
                            Rest {rx.restSeconds}s
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Running Day Interactive View */}
      {isRunningDay && (
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft-bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-soft-fg)]">
                    Week {runPlanWeek.week} · {runPlanWeek.phaseLabel}
                  </span>
                  {runPlanWeek.isTaperWeek && (
                    <span className="rounded-full bg-[var(--status-partial-bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--status-partial-fg)]">
                      Taper Week
                    </span>
                  )}
                  {runPlanWeek.isGoalWeek && (
                    <span className="rounded-full bg-[var(--status-yes-bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--status-yes-fg)]">
                      10K Goal Week
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-extrabold text-[var(--text-primary)]">
                  {runningPrescription}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Weekly Running Target: <strong className="text-[var(--text-secondary)]">{runPlanWeek.weeklyTargetText}</strong> ·
                  Logged this week: <strong className="tabular-nums text-[var(--text-secondary)]">{weekSummary.totalRunDistKm.toFixed(1)} km</strong>
                </p>
              </div>
            </div>

            {/* Spot-Running HIIT Substitute & Guardrails */}
            <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    Spot-Running HIIT Substitute (Home-Only Backup)
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    High-Knees Spot Jog 40s ON / 20s OFF × 10 rounds + 2 min cool-down (Max 1×/week).
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void updateDailyLog(calDay.day, { spotHiitUsed: !dayLog.spotHiitUsed })
                    }
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                      dayLog.spotHiitUsed
                        ? 'border-[var(--status-partial-border)] bg-[var(--status-partial-bg)] text-[var(--status-partial-fg)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {dayLog.spotHiitUsed ? 'Spot-HIIT Active ✓' : 'Use Spot-HIIT Today'}
                  </button>
                  <button
                    type="button"
                    onClick={startHiitTimer}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-bold text-[var(--accent-primary-fg)] hover:bg-[var(--accent-primary-hover)]"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    Launch 40/20 HIIT Timer
                  </button>
                </div>
              </div>

              {hiitUsage.isSaturdayLongRun && (
                <div
                  className="mt-3 flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--status-no-bg)',
                    borderColor: 'var(--status-no-border)',
                    color: 'var(--status-no-fg)',
                  }}
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Guardrail Warning: The Saturday Long Run builds your 10K endurance capacity and
                    should NEVER be substituted with spot running. Find an apartment loop, park, or
                    quiet street stretch!
                  </span>
                </div>
              )}

              {!hiitUsage.isSaturdayLongRun && hiitUsage.exceedsWeeklyCap && (
                <div
                  className="mt-3 flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--status-partial-bg)',
                    borderColor: 'var(--status-partial-border)',
                    color: 'var(--status-partial-fg)',
                  }}
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Weekly Limit Reached: Spot-Running HIIT was already used in Week {hiitUsage.week}{' '}
                    (Day {hiitUsage.usedDaysInWeek.filter((d) => d !== calDay.day).join(', ')}).
                    Cap is 1×/week so 10K progress does not stall.
                  </span>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Bengaluru Running Form & Safety Tips
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {PROGRAM_DATA.runningSafetyTips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {/* Rest Day View */}
      {calDay.category === 'rest' && (
        <Card className="p-5">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Sunday Active Recovery Protocol
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Full stretching routine (15 min) + optional gentle walk. No strength or running today —
            prioritize 7–8 hours of sleep, hydration, and meal prep for Week {calDay.week + 1 <= 14 ? calDay.week + 1 : 14}.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PROGRAM_DATA.generalRules.slice(0, 4).map((rule, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]"
              >
                {rule}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
