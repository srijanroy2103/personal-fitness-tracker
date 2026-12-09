import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Dumbbell,
  Flame,
  Footprints,
  Info,
  Search,
} from 'lucide-react';
import { Card, PhaseBadge } from '../components/UiPrimitives';
import { useProgram } from '../context/ProgramContext';
import { PROGRAM_DATA } from '../data/programData';
import type { PhaseNumber, StrengthExerciseTemplate } from '../types/program';

type PlansTab = 'split' | 'strength' | 'running' | 'library';

export const PlansLibraryPage: React.FC = () => {
  const { dashboardMetrics, openExerciseCue, startHiitTimer } = useProgram();
  const [activeTab, setActiveTab] = useState<PlansTab>('strength');
  const [libraryQuery, setLibraryQuery] = useState('');
  const [libraryCategory, setLibraryCategory] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');

  const currentPhase: PhaseNumber = dashboardMetrics.programStatus.currentPhase ?? 1;
  const currentWeek = dashboardMetrics.programStatus.currentWeek ?? 1;

  const equipmentOptions = useMemo(() => {
    const set = new Set(PROGRAM_DATA.exerciseLibrary.map((e) => e.equipment));
    return Array.from(set);
  }, []);

  const filteredLibrary = useMemo(() => {
    const q = libraryQuery.trim().toLowerCase();
    return PROGRAM_DATA.exerciseLibrary.filter((item) => {
      if (libraryCategory !== 'all' && item.category !== libraryCategory) return false;
      if (equipmentFilter !== 'all' && item.equipment !== equipmentFilter) return false;
      if (q) {
        const hay =
          `${item.name} ${item.musclesWorked} ${item.equipment} ${item.formCue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [libraryQuery, libraryCategory, equipmentFilter]);

  const strengthBlocks: Array<{ title: string; items: StrengthExerciseTemplate[] }> = [
    { title: 'Monday — Full-Body Strength', items: PROGRAM_DATA.strengthTemplates.monday },
    {
      title: 'Wednesday — Upper Body (Chest-Shaping Focus)',
      items: PROGRAM_DATA.strengthTemplates.wednesday,
    },
    {
      title: 'Friday — Lower Body (Leg-Strength Focus)',
      items: PROGRAM_DATA.strengthTemplates.friday,
    },
    { title: 'Core Exercise Bank (Rotate 2 Finishers)', items: PROGRAM_DATA.strengthTemplates.coreBank },
  ];

  const tabs: Array<{ id: PlansTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'split', label: 'Weekly Split', icon: Calendar },
    { id: 'strength', label: 'Strength Templates', icon: Dumbbell },
    { id: 'running', label: '14-Week Running Plan', icon: Footprints },
    { id: 'library', label: 'Exercise Library (27)', icon: BookOpen },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Training Plans & Exercise Library
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Complete reference extracted from your workbook: 7-day split, Phase 1–4 progression
          matrices, 14-week 10K build, and 27 exercise guides.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: WEEKLY SPLIT */}
      {activeTab === 'split' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {PROGRAM_DATA.weeklySplit.map((row) => (
              <Card key={row.day} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-[var(--text-primary)]">{row.day}</h2>
                  <span className="tabular-nums rounded-full bg-[var(--accent-soft-bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-soft-fg)]">
                    {row.duration}
                  </span>
                </div>
                <p className="mt-1 text-xs font-bold text-[var(--accent-primary)]">{row.focus}</p>
                <div className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]">
                  <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5">
                    <span className="font-bold text-[var(--text-primary)]">Morning: </span>
                    {row.morningOption}
                  </div>
                  <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5">
                    <span className="font-bold text-[var(--text-primary)]">Evening: </span>
                    {row.eveningOption}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-4 text-xs text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">Core Finisher Rule: </strong>
            {PROGRAM_DATA.coreFinisherNote}
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              8 General Rules (All 98 Days)
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]">
              {PROGRAM_DATA.generalRules.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {/* TAB 2: STRENGTH TEMPLATES (PHASE 1–4 PROGRESSION MATRIX) */}
      {activeTab === 'strength' && (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="text-xs text-[var(--text-secondary)]">
              Phase 1 (Wk 1–3) → Phase 2 (Wk 4–6) → Phase 3 (Wk 7–10) → Phase 4 (Wk 11–14)
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
              <span>Active Highlight:</span>
              <PhaseBadge phase={currentPhase} />
            </div>
          </Card>

          {strengthBlocks.map((block) => (
            <Card key={block.title} className="overflow-hidden">
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
                <h2 className="text-sm font-extrabold text-[var(--text-primary)]">{block.title}</h2>
              </div>

              {/* Mobile Cards */}
              <div className="divide-y divide-[var(--border-subtle)] md:hidden">
                {block.items.map((ex) => (
                  <div key={ex.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">{ex.name}</h3>
                        <p className="text-xs text-[var(--accent-primary)]">{ex.targetArea}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openExerciseCue(ex.libraryExerciseId)}
                        className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-secondary)]"
                      >
                        Cue
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {([1, 2, 3, 4] as PhaseNumber[]).map((p) => {
                        const rx = ex.phases[p];
                        const isCur = p === currentPhase;
                        return (
                          <div
                            key={p}
                            className={`rounded-xl border p-2.5 text-[11px] ${
                              isCur
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft-bg)]/30'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                            }`}
                          >
                            <div className="font-bold text-[var(--text-primary)]">
                              Phase {p} {isCur ? '★' : ''}
                            </div>
                            <div className="mt-0.5 whitespace-pre-line text-[var(--text-secondary)]">
                              {rx.rawText}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      <strong>Progression:</strong> {ex.progressionTechnique}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Matrix Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-3">Exercise</th>
                      <th className="px-3 py-3">Target</th>
                      {([1, 2, 3, 4] as PhaseNumber[]).map((p) => (
                        <th
                          key={p}
                          className={`px-3 py-3 ${
                            p === currentPhase
                              ? 'bg-[var(--accent-soft-bg)]/40 text-[var(--accent-soft-fg)]'
                              : ''
                          }`}
                        >
                          Phase {p} {p === currentPhase ? '· Current' : ''}
                        </th>
                      ))}
                      <th className="px-4 py-3">Progression</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {block.items.map((ex) => (
                      <tr key={ex.id} className="hover:bg-[var(--bg-elevated)]/50">
                        <td className="px-4 py-3 font-bold text-[var(--text-primary)]">
                          <div>{ex.name}</div>
                          <button
                            type="button"
                            onClick={() => openExerciseCue(ex.libraryExerciseId)}
                            className="mt-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
                          >
                            View Form Cue →
                          </button>
                        </td>
                        <td className="px-3 py-3 text-[var(--text-secondary)]">{ex.targetArea}</td>
                        {([1, 2, 3, 4] as PhaseNumber[]).map((p) => (
                          <td
                            key={p}
                            className={`tabular-nums px-3 py-3 whitespace-pre-line text-[var(--text-secondary)] ${
                              p === currentPhase
                                ? 'bg-[var(--accent-soft-bg)]/20 font-semibold text-[var(--text-primary)]'
                                : ''
                            }`}
                          >
                            {ex.phases[p].rawText}
                          </td>
                        ))}
                        <td className="px-4 py-3 text-[var(--text-muted)]">
                          {ex.progressionTechnique}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 3: 14-WEEK RUNNING PLAN */}
      {activeTab === 'running' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <div>
                <div className="font-bold text-[var(--text-primary)]">
                  {PROGRAM_DATA.bengaluruContext.title}
                </div>
                <p className="mt-1">{PROGRAM_DATA.bengaluruContext.description}</p>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="divide-y divide-[var(--border-subtle)] md:hidden">
              {PROGRAM_DATA.runningPlan.map((r) => {
                const isCur = r.week === currentWeek;
                return (
                  <div
                    key={r.week}
                    className={`p-4 space-y-2 ${isCur ? 'bg-[var(--accent-soft-bg)]/25' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-sm font-extrabold">Week {r.week}</span>
                        <PhaseBadge phase={r.phase} label={r.phaseLabel} />
                      </div>
                      <span className="tabular-nums text-xs font-bold text-[var(--accent-primary)]">
                        {r.weeklyTargetText}
                      </span>
                    </div>
                    <div className="space-y-1 text-xs text-[var(--text-secondary)]">
                      <div>
                        <strong>Tue Intervals:</strong> {r.tuesdayIntervals}
                      </div>
                      <div>
                        <strong>Thu Tempo:</strong> {r.thursdayTempo}
                      </div>
                      <div>
                        <strong>Sat Long Run:</strong> {r.saturdayLongRun}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-3">Week</th>
                    <th className="px-4 py-3">Phase</th>
                    <th className="px-4 py-3">Tuesday — Intervals</th>
                    <th className="px-4 py-3">Thursday — Tempo/Steady</th>
                    <th className="px-4 py-3">Saturday — Long Run</th>
                    <th className="px-4 py-3">Weekly Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {PROGRAM_DATA.runningPlan.map((r) => {
                    const isCur = r.week === currentWeek;
                    return (
                      <tr
                        key={r.week}
                        className={
                          r.isGoalWeek
                            ? 'bg-[var(--status-yes-bg)]/40 font-semibold'
                            : isCur
                            ? 'bg-[var(--accent-soft-bg)]/30 font-semibold'
                            : 'hover:bg-[var(--bg-elevated)]/50'
                        }
                      >
                        <td className="tabular-nums px-4 py-3 font-extrabold text-[var(--text-primary)]">
                          W{r.week} {isCur ? '★' : ''}
                        </td>
                        <td className="px-4 py-3">
                          <PhaseBadge phase={r.phase} label={r.phaseLabel} />
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {r.tuesdayIntervals}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)]">{r.thursdayTempo}</td>
                        <td className="px-4 py-3 font-bold text-[var(--text-primary)]">
                          {r.saturdayLongRun}
                        </td>
                        <td className="tabular-nums px-4 py-3 font-bold text-[var(--accent-primary)]">
                          {r.weeklyTargetText}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Spot Running HIIT + Safety Tips */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <AlertTriangle className="h-4 w-4 text-[var(--chart-series-3)]" />
                  {PROGRAM_DATA.spotRunningHiit.title}
                </div>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {PROGRAM_DATA.spotRunningHiit.description}
              </p>
              <button
                type="button"
                onClick={startHiitTimer}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-primary-fg)]"
              >
                <Flame className="h-4 w-4" />
                Start 40s ON / 20s OFF × 10 HIIT Timer
              </button>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Running Form & Safety Tips
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]">
                {PROGRAM_DATA.runningSafetyTips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 4: SEARCHABLE EXERCISE LIBRARY (ALL 27 ENTRIES) */}
      {activeTab === 'library' && (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  type="text"
                  placeholder="Search exercise, muscle, cue..."
                  value={libraryQuery}
                  onChange={(e) => setLibraryQuery(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
              <select
                aria-label="Filter library by category"
                value={libraryCategory}
                onChange={(e) => setLibraryCategory(e.target.value)}
                className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                <option value="all">All Categories (27)</option>
                <option value="strength">Strength</option>
                <option value="core">Core</option>
                <option value="warmup">Warm-Up</option>
                <option value="cooldown">Cool-Down</option>
              </select>
              <select
                aria-label="Filter library by equipment"
                value={equipmentFilter}
                onChange={(e) => setEquipmentFilter(e.target.value)}
                className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                <option value="all">All Equipment</option>
                {equipmentOptions.map((eq) => (
                  <option key={eq} value={eq}>
                    {eq}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredLibrary.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-[var(--accent-soft-bg)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-soft-fg)]">
                        {item.category} · {item.equipment}
                      </span>
                      <h3 className="mt-1.5 text-base font-extrabold text-[var(--text-primary)]">
                        {item.name}
                      </h3>
                      <p className="text-xs font-semibold text-[var(--accent-primary)]">
                        {item.musclesWorked}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">Form Cue: </strong>
                    {item.formCue}
                  </p>
                  <p className="mt-2 rounded-xl bg-[var(--status-no-bg)] p-2.5 text-xs font-medium text-[var(--status-no-fg)]">
                    <strong>Avoid: </strong>
                    {item.commonMistake}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
