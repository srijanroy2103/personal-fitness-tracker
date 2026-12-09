import React from 'react';
import type { CompletionStatus, PhaseNumber, WorkoutCategory } from '../types/program';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs transition-colors ${className}`}
  >
    {children}
  </div>
);

export const PhaseBadge: React.FC<{
  phase: PhaseNumber;
  label?: string;
  compact?: boolean;
}> = ({ phase, label, compact = false }) => {
  const defaultLabels: Record<PhaseNumber, string> = {
    1: compact ? 'P1' : 'Phase 1 · Foundation',
    2: compact ? 'P2' : 'Phase 2 · Build',
    3: compact ? 'P3' : 'Phase 3 · Intensify',
    4: compact ? 'P4' : 'Phase 4 · Peak',
  };

  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-tight whitespace-nowrap"
      style={{
        backgroundColor: `var(--phase-${phase}-bg)`,
        color: `var(--phase-${phase}-fg)`,
      }}
    >
      {label ?? defaultLabels[phase]}
    </span>
  );
};

export const StatusBadge: React.FC<{
  status: CompletionStatus | null;
  isRestDay?: boolean;
}> = ({ status, isRestDay = false }) => {
  if (status === 'Yes') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
        style={{
          backgroundColor: 'var(--status-yes-bg)',
          color: 'var(--status-yes-fg)',
        }}
      >
        Yes
      </span>
    );
  }
  if (status === 'Partial') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
        style={{
          backgroundColor: 'var(--status-partial-bg)',
          color: 'var(--status-partial-fg)',
        }}
      >
        Partial
      </span>
    );
  }
  if (status === 'No') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
        style={{
          backgroundColor: 'var(--status-no-bg)',
          color: 'var(--status-no-fg)',
        }}
      >
        No
      </span>
    );
  }
  if (isRestDay) {
    return (
      <span
        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
        style={{
          backgroundColor: 'var(--status-rest-bg)',
          color: 'var(--status-rest-fg)',
        }}
      >
        Rest
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
      Unlogged
    </span>
  );
};

export function getCategoryAccentClass(category: WorkoutCategory): string {
  if (category === 'rest') return 'text-[var(--text-muted)]';
  if (category.startsWith('running')) return 'text-[var(--chart-series-2)]';
  return 'text-[var(--accent-primary)]';
}
