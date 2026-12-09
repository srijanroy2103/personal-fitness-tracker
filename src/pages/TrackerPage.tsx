import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Crosshair,
  Edit3,
  Filter,
  Search,
  X,
} from 'lucide-react';
import { Card, PhaseBadge, StatusBadge } from '../components/UiPrimitives';
import { useProgram } from '../context/ProgramContext';
import { createEmptyDailyLog } from '../db/database';
import type { CompletionStatus, ComputedCalendarDay, PhaseNumber } from '../types/program';
import { formatDisplayDate } from '../utils/calculations';

export const TrackerPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { calendar, logsByDay, dashboardMetrics, updateDailyLog } = useProgram();

  const [phaseFilter, setPhaseFilter] = useState<'all' | PhaseNumber>('all');
  const [weekFilter, setWeekFilter] = useState<'all' | number>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'strength' | 'running' | 'rest'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CompletionStatus | 'unlogged'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingDay, setEditingDay] = useState<number | null>(null);

  // Allow deep-linking to ?day=X (e.g. from Heatmap or Weekly Summary)
  useEffect(() => {
    const param = searchParams.get('day');
    if (param) {
      const parsed = Number(param);
      if (parsed >= 1 && parsed <= 98) {
        setEditingDay(parsed);
      }
    }
  }, [searchParams]);

  const activeTodayDay = dashboardMetrics.programStatus.activeViewDay;

  const filteredDays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return calendar.filter((c) => {
      if (phaseFilter !== 'all' && c.phase !== phaseFilter) return false;
      if (weekFilter !== 'all' && c.week !== weekFilter) return false;
      if (typeFilter === 'strength' && !c.category.startsWith('strength')) return false;
      if (typeFilter === 'running' && !c.category.startsWith('running')) return false;
      if (typeFilter === 'rest' && c.category !== 'rest') return false;

      const log = logsByDay.get(c.day);
      if (statusFilter === 'unlogged') {
        if (log?.completed) return false;
      } else if (statusFilter !== 'all') {
        if (log?.completed !== statusFilter) return false;
      }

      if (q) {
        const hay = `${c.day} ${c.date} ${c.weekday} ${c.workoutType} ${log?.notes ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [calendar, logsByDay, phaseFilter, weekFilter, typeFilter, statusFilter, searchQuery]);

  const handleJumpToToday = () => {
    setPhaseFilter('all');
    setWeekFilter('all');
    setTypeFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
    setEditingDay(activeTodayDay);
  };

  const closeModal = () => {
    setEditingDay(null);
    if (searchParams.has('day')) {
      setSearchParams({});
    }
  };

  const editingCalDay: ComputedCalendarDay | null =
    editingDay !== null ? calendar[editingDay - 1] ?? null : null;
  const editingLog =
    editingDay !== null ? logsByDay.get(editingDay) ?? createEmptyDailyLog(editingDay) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            98-Day Calendar & Daily Tracker
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Filter any week or phase and inline-log or edit any Day 1–98.
          </p>
        </div>

        <button
          type="button"
          onClick={handleJumpToToday}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-primary-fg)] hover:bg-[var(--accent-primary-hover)]"
        >
          <Crosshair className="h-4 w-4" />
          Jump to Today (Day {activeTodayDay})
        </button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
          <Filter className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          Filters ({filteredDays.length} of 98 days)
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search day, workout, notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by phase"
            value={phaseFilter}
            onChange={(e) =>
              setPhaseFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as PhaseNumber))
            }
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="all">All Phases (1–4)</option>
            <option value="1">Phase 1 - Foundation</option>
            <option value="2">Phase 2 - Build</option>
            <option value="3">Phase 3 - Intensify</option>
            <option value="4">Phase 4 - Peak</option>
          </select>

          <select
            aria-label="Filter by week"
            value={weekFilter}
            onChange={(e) =>
              setWeekFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="all">All Weeks (1–14)</option>
            {Array.from({ length: 14 }, (_, i) => i + 1).map((w) => (
              <option key={w} value={w}>
                Week {w}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by workout type"
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'all' | 'strength' | 'running' | 'rest')
            }
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="all">All Workout Types</option>
            <option value="strength">Strength Days (Mon/Wed/Fri)</option>
            <option value="running">Running Days (Tue/Thu/Sat)</option>
            <option value="rest">Rest Days (Sun)</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | CompletionStatus | 'unlogged')
            }
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="all">All Statuses</option>
            <option value="Yes">Completed (Yes)</option>
            <option value="Partial">Partial</option>
            <option value="No">Missed (No)</option>
            <option value="unlogged">Unlogged</option>
          </select>
        </div>
      </Card>

      {/* Mobile Card List (< 768px) */}
      <div className="space-y-3 md:hidden">
        {filteredDays.map((c) => {
          const log = logsByDay.get(c.day);
          const isCurrent = c.day === activeTodayDay;
          return (
            <Card
              key={c.day}
              className={`p-4 ${isCurrent ? 'ring-2 ring-[var(--accent-primary)]' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="tabular-nums text-xs font-extrabold text-[var(--accent-primary)]">
                      Day {c.day}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      · {formatDisplayDate(c.date, 'withWeekday')}
                    </span>
                    <PhaseBadge phase={c.phase} compact />
                  </div>
                  <div className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                    {c.workoutType}
                  </div>
                </div>
                <StatusBadge status={log?.completed ?? null} isRestDay={c.category === 'rest'} />
              </div>

              <div className="tabular-nums mt-3 grid grid-cols-4 gap-2 rounded-xl bg-[var(--bg-elevated)] p-2.5 text-center text-[11px]">
                <div>
                  <div className="text-[var(--text-muted)]">Run</div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {log?.runDistKm != null ? `${log.runDistKm}km` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Sleep</div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {log?.sleepHrs != null ? `${log.sleepHrs}h` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Wt</div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {log?.weightKg != null ? `${log.weightKg}kg` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Water</div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {log?.waterL != null ? `${log.waterL}L` : '—'}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(['Yes', 'Partial', 'No'] as CompletionStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        void updateDailyLog(c.day, {
                          completed: log?.completed === st ? null : st,
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                        log?.completed === st
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-fg)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDay(c.day)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Desktop Table View (>= 768px) */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Day</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Phase / Wk</th>
                <th className="px-4 py-3">Workout Assigned</th>
                <th className="px-4 py-3">Completed?</th>
                <th className="px-4 py-3">Run (km)</th>
                <th className="px-4 py-3">Sleep</th>
                <th className="px-4 py-3">Weight</th>
                <th className="px-4 py-3">Water</th>
                <th className="px-4 py-3 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredDays.map((c) => {
                const log = logsByDay.get(c.day);
                const isCurrent = c.day === activeTodayDay;
                return (
                  <tr
                    key={c.day}
                    className={`transition-colors hover:bg-[var(--bg-elevated)]/60 ${
                      isCurrent ? 'bg-[var(--accent-soft-bg)]/25' : ''
                    }`}
                  >
                    <td className="tabular-nums px-4 py-3 font-extrabold text-[var(--text-primary)]">
                      #{c.day}
                    </td>
                    <td className="tabular-nums px-4 py-3 whitespace-nowrap text-[var(--text-secondary)]">
                      {formatDisplayDate(c.date, 'withWeekday')}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <PhaseBadge phase={c.phase} compact />
                        <span className="tabular-nums text-[var(--text-muted)]">W{c.week}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">
                      {c.workoutType}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Completion status for day ${c.day}`}
                        value={log?.completed ?? ''}
                        onChange={(e) =>
                          void updateDailyLog(c.day, {
                            completed:
                              e.target.value === ''
                                ? null
                                : (e.target.value as CompletionStatus),
                          })
                        }
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-semibold text-[var(--text-primary)]"
                      >
                        <option value="">{c.category === 'rest' ? 'Rest' : '—'}</option>
                        <option value="Yes">Yes</option>
                        <option value="Partial">Partial</option>
                        <option value="No">No</option>
                      </select>
                    </td>
                    <td className="tabular-nums px-4 py-3 text-[var(--text-secondary)]">
                      {log?.runDistKm != null ? `${log.runDistKm}` : '—'}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-[var(--text-secondary)]">
                      {log?.sleepHrs != null ? `${log.sleepHrs}h` : '—'}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-[var(--text-secondary)]">
                      {log?.weightKg != null ? `${log.weightKg}kg` : '—'}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-[var(--text-secondary)]">
                      {log?.waterL != null ? `${log.waterL}L` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingDay(c.day)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                      >
                        <Edit3 className="h-3 w-3" /> Log
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Log Editor */}
      {editingCalDay && editingLog && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit Day ${editingCalDay.day}`}
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span className="tabular-nums text-xs font-bold text-[var(--accent-primary)]">
                    Day {editingCalDay.day} of 98 · Week {editingCalDay.week}
                  </span>
                  <PhaseBadge phase={editingCalDay.phase} compact />
                </div>
                <h2 className="mt-1.5 text-lg font-extrabold text-[var(--text-primary)]">
                  {editingCalDay.workoutType}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {formatDisplayDate(editingCalDay.date, 'medium')} ({editingCalDay.weekday})
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Close day editor"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              <span className="text-xs font-bold text-[var(--text-muted)]">Completed?</span>
              <div className="mt-1.5 grid grid-cols-4 gap-2">
                {(['Yes', 'Partial', 'No'] as CompletionStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      void updateDailyLog(editingCalDay.day, {
                        completed: editingLog.completed === st ? null : st,
                      })
                    }
                    className={`rounded-xl border py-2 text-xs font-bold ${
                      editingLog.completed === st
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => void updateDailyLog(editingCalDay.day, { completed: null })}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 text-xs font-semibold text-[var(--text-muted)]"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                Duration (min)
                <input
                  type="number"
                  min={0}
                  value={editingLog.durationMin ?? ''}
                  onChange={(e) =>
                    void updateDailyLog(editingCalDay.day, {
                      durationMin: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                Run Distance (km)
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={editingLog.runDistKm ?? ''}
                  onChange={(e) =>
                    void updateDailyLog(editingCalDay.day, {
                      runDistKm: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                Sleep (hrs)
                <input
                  type="number"
                  min={0}
                  max={16}
                  step="0.1"
                  value={editingLog.sleepHrs ?? ''}
                  onChange={(e) =>
                    void updateDailyLog(editingCalDay.day, {
                      sleepHrs: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                Weight (kg)
                <input
                  type="number"
                  min={30}
                  max={250}
                  step="0.1"
                  value={editingLog.weightKg ?? ''}
                  onChange={(e) =>
                    void updateDailyLog(editingCalDay.day, {
                      weightKg: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                Water (L)
                <input
                  type="number"
                  min={0}
                  max={12}
                  step="0.25"
                  value={editingLog.waterL ?? ''}
                  onChange={(e) =>
                    void updateDailyLog(editingCalDay.day, {
                      waterL: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                Energy (1–5)
                <select
                  value={editingLog.energy ?? ''}
                  onChange={(e) =>
                    void updateDailyLog(editingCalDay.day, {
                      energy:
                        e.target.value === ''
                          ? null
                          : (Number(e.target.value) as 1 | 2 | 3 | 4 | 5),
                    })
                  }
                  className="tabular-nums mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="mt-3 block text-xs font-semibold text-[var(--text-muted)]">
              Notes
              <textarea
                rows={2}
                value={editingLog.notes}
                onChange={(e) => void updateDailyLog(editingCalDay.day, { notes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </label>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-bold text-[var(--accent-primary-fg)]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
