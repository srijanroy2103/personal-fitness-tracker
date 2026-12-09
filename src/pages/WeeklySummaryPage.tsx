import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import { Card, PhaseBadge, StatusBadge } from '../components/UiPrimitives';
import { useProgram } from '../context/ProgramContext';
import { formatDisplayDate } from '../utils/calculations';

export const WeeklySummaryPage: React.FC = () => {
  const navigate = useNavigate();
  const { weeklySummaries, overallSummary, logsByDay } = useProgram();
  const [expandedWeek, setExpandedWeek] = useState<number | null>(1);

  const toggleWeek = (week: number) => {
    setExpandedWeek((prev) => (prev === week ? null : week));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          14-Week Summary
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Auto-calculated weekly stats from Daily Tracker. Click any week to inspect its 7 daily
          sessions.
        </p>
      </div>

      {/* Overall Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Card className="p-4">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Total Workouts</div>
          <div className="tabular-nums mt-1 text-xl font-extrabold text-[var(--text-primary)]">
            {overallSummary.totalWorkoutsDone} / 84
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Overall Adherence</div>
          <div className="tabular-nums mt-1 text-xl font-extrabold text-[var(--accent-primary)]">
            {overallSummary.overallAdherencePct.toFixed(1)}%
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Total Run Distance</div>
          <div className="tabular-nums mt-1 text-xl font-extrabold text-[var(--text-primary)]">
            {overallSummary.totalRunDistKm.toFixed(1)} km
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Avg Sleep (Logged)</div>
          <div className="tabular-nums mt-1 text-xl font-extrabold text-[var(--text-primary)]">
            {overallSummary.avgSleepHrs !== null ? `${overallSummary.avgSleepHrs.toFixed(1)} hrs` : '—'}
          </div>
        </Card>
        <Card className="col-span-2 p-4 lg:col-span-1">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Weight Trend Delta</div>
          <div className="tabular-nums mt-1 text-xl font-extrabold text-[var(--text-primary)]">
            {overallSummary.overallWeightChangeKg !== null
              ? `${overallSummary.overallWeightChangeKg > 0 ? '+' : ''}${overallSummary.overallWeightChangeKg.toFixed(1)} kg`
              : '—'}
          </div>
        </Card>
      </div>

      {/* Mobile Cards (< 768px) */}
      <div className="space-y-3 md:hidden">
        {weeklySummaries.map((w) => {
          const isOpen = expandedWeek === w.week;
          return (
            <Card key={w.week} className="overflow-hidden">
              <button
                type="button"
                onClick={() => toggleWeek(w.week)}
                className="flex w-full items-center justify-between gap-3 p-4 text-left"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-sm font-extrabold text-[var(--text-primary)]">
                      Week {w.week}
                    </span>
                    <PhaseBadge phase={w.phase} compact />
                  </div>
                  <div className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                    {formatDisplayDate(w.startDate, 'short')} – {formatDisplayDate(w.endDate, 'short')}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="tabular-nums text-sm font-extrabold text-[var(--accent-primary)]">
                      {w.adherencePct.toFixed(0)}%
                    </div>
                    <div className="tabular-nums text-xs text-[var(--text-muted)]">
                      {w.totalRunDistKm.toFixed(1)} / {w.targetRunKm} km
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2">
                  <div className="tabular-nums grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                      <div className="text-[var(--text-muted)]">Done</div>
                      <div className="font-bold">{w.workoutsDone} / 6</div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                      <div className="text-[var(--text-muted)]">Avg Sleep</div>
                      <div className="font-bold">
                        {w.avgSleepHrs !== null ? `${w.avgSleepHrs.toFixed(1)}h` : '—'}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-surface)] p-2">
                      <div className="text-[var(--text-muted)]">Avg Weight</div>
                      <div className="font-bold">
                        {w.avgWeightKg !== null ? `${w.avgWeightKg.toFixed(1)}kg` : '—'}
                      </div>
                    </div>
                  </div>
                  {w.days.map((d) => {
                    const log = logsByDay.get(d.day);
                    return (
                      <div
                        key={d.day}
                        onClick={() => navigate(`/tracker?day=${d.day}`)}
                        className="flex cursor-pointer items-center justify-between rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[var(--text-primary)]">
                            Day {d.day} · {d.weekday.slice(0, 3)} ({formatDisplayDate(d.date, 'short')})
                          </div>
                          <div className="text-[var(--text-muted)]">{d.workoutType}</div>
                        </div>
                        <StatusBadge
                          status={log?.completed ?? null}
                          isRestDay={d.category === 'rest'}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Desktop Expandable Table (>= 768px) */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Week</th>
                <th className="px-4 py-3">Phase</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Workouts / 6</th>
                <th className="px-4 py-3">Adherence %</th>
                <th className="px-4 py-3">Run Dist (km)</th>
                <th className="px-4 py-3">Avg Sleep</th>
                <th className="px-4 py-3">Avg Weight</th>
                <th className="px-4 py-3">Weight Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {weeklySummaries.map((w) => {
                const isOpen = expandedWeek === w.week;
                return (
                  <React.Fragment key={w.week}>
                    <tr
                      onClick={() => toggleWeek(w.week)}
                      className="cursor-pointer transition-colors hover:bg-[var(--bg-elevated)]/70"
                    >
                      <td className="tabular-nums px-4 py-3 font-extrabold text-[var(--text-primary)]">
                        <span className="inline-flex items-center gap-1.5">
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          )}
                          Week {w.week}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <PhaseBadge phase={w.phase} />
                      </td>
                      <td className="tabular-nums px-4 py-3 whitespace-nowrap text-[var(--text-secondary)]">
                        {formatDisplayDate(w.startDate, 'short')} –{' '}
                        {formatDisplayDate(w.endDate, 'short')}
                      </td>
                      <td className="tabular-nums px-4 py-3 font-bold text-[var(--text-primary)]">
                        {w.workoutsDone}
                      </td>
                      <td className="tabular-nums px-4 py-3 font-bold text-[var(--accent-primary)]">
                        {w.adherencePct.toFixed(1)}%
                      </td>
                      <td className="tabular-nums px-4 py-3 text-[var(--text-primary)]">
                        <span className="font-bold">{w.totalRunDistKm.toFixed(1)}</span>{' '}
                        <span className="text-[var(--text-muted)]">/ {w.targetRunKm} km</span>
                      </td>
                      <td className="tabular-nums px-4 py-3 text-[var(--text-secondary)]">
                        {w.avgSleepHrs !== null ? `${w.avgSleepHrs.toFixed(1)} hrs` : '—'}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-[var(--text-secondary)]">
                        {w.avgWeightKg !== null ? `${w.avgWeightKg.toFixed(1)} kg` : '—'}
                      </td>
                      <td className="tabular-nums px-4 py-3 font-semibold text-[var(--text-primary)]">
                        {w.weightChangeKg !== null
                          ? `${w.weightChangeKg > 0 ? '+' : ''}${w.weightChangeKg.toFixed(1)} kg`
                          : '—'}
                      </td>
                    </tr>

                    {isOpen && (
                      <tr>
                        <td colSpan={9} className="bg-[var(--bg-elevated)]/60 p-4">
                          <div className="grid grid-cols-1 gap-2 lg:grid-cols-7">
                            {w.days.map((d) => {
                              const log = logsByDay.get(d.day);
                              return (
                                <button
                                  key={d.day}
                                  type="button"
                                  onClick={() => navigate(`/tracker?day=${d.day}`)}
                                  className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-left transition-colors hover:border-[var(--accent-primary)]"
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="tabular-nums text-[11px] font-extrabold text-[var(--accent-primary)]">
                                        D{d.day} · {d.weekday.slice(0, 3)}
                                      </span>
                                      <ExternalLink className="h-3 w-3 text-[var(--text-muted)]" />
                                    </div>
                                    <div className="mt-1 text-[11px] font-bold text-[var(--text-primary)] line-clamp-2">
                                      {d.workoutType}
                                    </div>
                                  </div>
                                  <div className="mt-2.5 flex items-center justify-between gap-1">
                                    <StatusBadge
                                      status={log?.completed ?? null}
                                      isRestDay={d.category === 'rest'}
                                    />
                                    {log?.runDistKm ? (
                                      <span className="tabular-nums text-[10px] font-bold text-[var(--text-muted)]">
                                        {log.runDistKm}km
                                      </span>
                                    ) : null}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
            <tfoot className="border-t-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] font-bold text-[var(--text-primary)]">
              <tr>
                <td colSpan={3} className="px-4 py-3 text-xs uppercase tracking-wider">
                  Total / Overall (14 Weeks)
                </td>
                <td className="tabular-nums px-4 py-3">{overallSummary.totalWorkoutsDone} / 84</td>
                <td className="tabular-nums px-4 py-3 text-[var(--accent-primary)]">
                  {overallSummary.overallAdherencePct.toFixed(1)}%
                </td>
                <td className="tabular-nums px-4 py-3">
                  {overallSummary.totalRunDistKm.toFixed(1)} km
                </td>
                <td className="tabular-nums px-4 py-3">
                  {overallSummary.avgSleepHrs !== null
                    ? `${overallSummary.avgSleepHrs.toFixed(1)} hrs`
                    : '—'}
                </td>
                <td className="px-4 py-3">—</td>
                <td className="tabular-nums px-4 py-3">
                  {overallSummary.overallWeightChangeKg !== null
                    ? `${overallSummary.overallWeightChangeKg > 0 ? '+' : ''}${overallSummary.overallWeightChangeKg.toFixed(1)} kg`
                    : '—'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </div>
  );
};
