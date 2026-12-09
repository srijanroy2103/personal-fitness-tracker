import React from 'react';
import {
  Flame,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Timer as TimerIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useProgram } from '../context/ProgramContext';

const REST_PRESETS = [30, 45, 60, 75, 90];

function formatSeconds(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FloatingTimerDock: React.FC = () => {
  const {
    timer,
    startRestTimer,
    startHiitTimer,
    toggleTimerRunning,
    resetTimer,
    closeTimerDrawer,
    minimizeTimerDrawer,
    toggleTimerSound,
  } = useProgram();

  if (!timer.isOpen) return null;

  const progressPct =
    timer.presetSeconds > 0
      ? Math.max(
          0,
          Math.min(100, ((timer.presetSeconds - timer.remainingSeconds) / timer.presetSeconds) * 100)
        )
      : 100;

  if (timer.isMinimized) {
    return (
      <div className="fixed right-4 bottom-20 z-40 flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 shadow-xl md:right-6 md:bottom-6">
        <TimerIcon className="h-4 w-4 text-[var(--accent-primary)]" />
        <span className="tabular-nums text-sm font-bold text-[var(--text-primary)]">
          {formatSeconds(timer.remainingSeconds)}
        </span>
        <button
          type="button"
          onClick={toggleTimerRunning}
          aria-label={timer.isRunning ? 'Pause timer' : 'Resume timer'}
          className="rounded-full bg-[var(--accent-primary)] p-1.5 text-[var(--accent-primary-fg)]"
        >
          {timer.isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={minimizeTimerDrawer}
          aria-label="Expand timer"
          className="rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed right-3 bottom-20 z-40 w-[calc(100vw-1.5rem)] max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-2xl md:right-6 md:bottom-6"
      role="region"
      aria-label="Workout Timer"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {timer.mode === 'hiit' ? (
            <Flame className="h-4 w-4 text-[var(--chart-series-3)]" />
          ) : (
            <TimerIcon className="h-4 w-4 text-[var(--accent-primary)]" />
          )}
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {timer.mode === 'hiit' ? 'HIIT Interval Timer' : 'Rest Countdown'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTimerSound}
            aria-label={timer.soundEnabled ? 'Mute timer sound' : 'Unmute timer sound'}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            {timer.soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={minimizeTimerDrawer}
            aria-label="Minimize timer"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <Minimize2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={closeTimerDrawer}
            aria-label="Close timer"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
        <button
          type="button"
          onClick={() => startRestTimer(60, 'Rest · 60s')}
          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            timer.mode === 'rest'
              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          Rest Timer
        </button>
        <button
          type="button"
          onClick={startHiitTimer}
          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            timer.mode === 'hiit'
              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          Spot HIIT (40/20×10)
        </button>
      </div>

      {/* Big Readout */}
      <div className="mt-4 text-center">
        <p className="text-xs font-medium text-[var(--text-muted)]">{timer.label}</p>
        <div
          className="tabular-nums mt-1 text-4xl font-extrabold tracking-tight text-[var(--text-primary)]"
          data-testid="timer-readout"
        >
          {formatSeconds(timer.remainingSeconds)}
        </div>
        {timer.mode === 'hiit' && (
          <div className="mt-1.5 flex items-center justify-center gap-2 text-xs font-semibold">
            <span
              className="rounded-full px-2.5 py-0.5 uppercase"
              style={{
                backgroundColor:
                  timer.hiitPhase === 'work'
                    ? 'var(--status-yes-bg)'
                    : timer.hiitPhase === 'rest'
                    ? 'var(--status-partial-bg)'
                    : 'var(--accent-soft-bg)',
                color:
                  timer.hiitPhase === 'work'
                    ? 'var(--status-yes-fg)'
                    : timer.hiitPhase === 'rest'
                    ? 'var(--status-partial-fg)'
                    : 'var(--accent-soft-fg)',
              }}
            >
              {timer.hiitPhase === 'work'
                ? '40s ON'
                : timer.hiitPhase === 'rest'
                ? '20s REST'
                : timer.hiitPhase === 'cooldown'
                ? '2m COOL-DOWN'
                : 'DONE'}
            </span>
            <span className="tabular-nums text-[var(--text-muted)]">
              Round {timer.hiitRound} / {timer.hiitTotalRounds}
            </span>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
        <div
          className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Controls */}
      <div className="mt-4 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={toggleTimerRunning}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-fg)] hover:bg-[var(--accent-primary-hover)]"
        >
          {timer.isRunning ? (
            <>
              <Pause className="h-4 w-4" /> Pause
            </>
          ) : (
            <>
              <Play className="h-4 w-4" /> {timer.remainingSeconds === 0 ? 'Restart' : 'Start'}
            </>
          )}
        </button>
        <button
          type="button"
          onClick={resetTimer}
          aria-label="Reset timer"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>

      {/* Rest Presets */}
      {timer.mode === 'rest' && (
        <div className="mt-3 flex items-center justify-between gap-1.5">
          {REST_PRESETS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => startRestTimer(sec, `Rest · ${sec}s`)}
              className={`tabular-nums flex-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors ${
                timer.presetSeconds === sec
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-fg)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {sec}s
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
