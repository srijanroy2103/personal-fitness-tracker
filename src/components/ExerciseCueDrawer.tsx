import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Dumbbell, Target, X } from 'lucide-react';
import { useProgram } from '../context/ProgramContext';

export const ExerciseCueDrawer: React.FC = () => {
  const { activeExerciseCue, closeExerciseCue } = useProgram();

  useEffect(() => {
    if (!activeExerciseCue) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeExerciseCue();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeExerciseCue, closeExerciseCue]);

  if (!activeExerciseCue) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-cue-title"
      onClick={closeExerciseCue}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-[var(--accent-soft-bg)] px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--accent-soft-fg)]">
              {activeExerciseCue.category}
            </span>
            <h2
              id="exercise-cue-title"
              className="mt-2 text-xl font-bold text-[var(--text-primary)]"
            >
              {activeExerciseCue.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeExerciseCue}
            aria-label="Close exercise cue drawer"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <Target className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Muscles Worked
            </div>
            <p className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
              {activeExerciseCue.musclesWorked}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <Dumbbell className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Equipment
            </div>
            <p className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
              {activeExerciseCue.equipment}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--status-yes-fg)]">
              <CheckCircle2 className="h-4 w-4" />
              How To (Form Cue)
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {activeExerciseCue.formCue}
            </p>
          </div>

          <div
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--status-no-bg)',
              borderColor: 'var(--status-no-border)',
            }}
          >
            <div
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--status-no-fg)' }}
            >
              <AlertTriangle className="h-4 w-4" />
              Common Mistake to Avoid
            </div>
            <p
              className="mt-2 text-sm leading-relaxed font-medium"
              style={{ color: 'var(--status-no-fg)' }}
            >
              {activeExerciseCue.commonMistake}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={closeExerciseCue}
            className="w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-primary-fg)] hover:bg-[var(--accent-primary-hover)] sm:w-auto"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
