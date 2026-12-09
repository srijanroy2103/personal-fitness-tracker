import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Flame,
  Monitor,
  Moon,
  Ruler,
  Settings,
  Sun,
  Timer,
} from 'lucide-react';
import { useProgram } from '../context/ProgramContext';
import { useTheme } from '../context/ThemeContext';
import type { ThemeMode } from '../types/program';
import { ExerciseCueDrawer } from './ExerciseCueDrawer';
import { FloatingTimerDock } from './FloatingTimerDock';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}

const ALL_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Today', shortLabel: 'Today', icon: Flame },
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Stats', icon: BarChart3 },
  { to: '/tracker', label: '98-Day Tracker', shortLabel: 'Tracker', icon: CalendarDays },
  { to: '/weekly', label: 'Weekly Summary', shortLabel: 'Weekly', icon: CalendarRange },
  { to: '/plans', label: 'Plans & Library', shortLabel: 'Plans', icon: BookOpen },
  { to: '/measurements', label: 'Measurements & Vault', shortLabel: 'Body', icon: Ruler },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_BOTTOM_TABS: NavItem[] = [
  ALL_NAV_ITEMS[0],
  ALL_NAV_ITEMS[1],
  ALL_NAV_ITEMS[2],
  ALL_NAV_ITEMS[4],
  ALL_NAV_ITEMS[5],
];

const THEME_OPTIONS: Array<{ mode: ThemeMode; label: string; icon: React.FC<{ className?: string }> }> = [
  { mode: 'light', label: 'Light', icon: Sun },
  { mode: 'dark', label: 'Dark', icon: Moon },
  { mode: 'system', label: 'Auto', icon: Monitor },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { dashboardMetrics, openTimerDrawer, updateSettings, settings } = useProgram();
  const { theme, resolvedTheme, cycleTheme } = useTheme();

  const handleThemeSelect = (mode: ThemeMode) => {
    void updateSettings({ theme: mode });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="flex min-h-screen">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-r md:border-[var(--border-subtle)] md:bg-[var(--bg-surface)] md:transition-all md:duration-200 ${
            sidebarCollapsed ? 'md:w-20' : 'md:w-64'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-4">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-xs font-black tracking-tight text-[var(--accent-primary-fg)]">
                10K
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[var(--text-primary)]">
                    90-Day Tracker
                  </div>
                  <div className="tabular-nums truncate text-xs text-[var(--text-muted)]">
                    {dashboardMetrics.programStatus.label}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary">
            {ALL_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-soft-bg)] font-semibold text-[var(--accent-soft-fg)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    } ${sidebarCollapsed ? 'justify-center' : ''}`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>

          <div className="space-y-3 border-t border-[var(--border-subtle)] p-3">
            <button
              type="button"
              onClick={openTimerDrawer}
              className={`flex w-full items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
              title="Open Rest & HIIT Timer"
            >
              <Timer className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              {!sidebarCollapsed && <span>Rest & HIIT Timer</span>}
            </button>

            {!sidebarCollapsed ? (
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                {THEME_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = theme === opt.mode;
                  return (
                    <button
                      key={opt.mode}
                      type="button"
                      onClick={() => handleThemeSelect(opt.mode)}
                      className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <button
                type="button"
                onClick={cycleTheme}
                aria-label="Toggle theme"
                className="flex w-full items-center justify-center rounded-xl bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Top Header */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 py-3 backdrop-blur-md md:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-xs font-black text-[var(--accent-primary-fg)]">
                10K
              </div>
              <div>
                <div className="text-sm font-bold leading-tight text-[var(--text-primary)]">
                  90-Day Tracker
                </div>
                <div className="tabular-nums text-[11px] font-medium text-[var(--text-muted)]">
                  {dashboardMetrics.programStatus.label}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <NavLink
                to="/weekly"
                className={({ isActive }) =>
                  `rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    isActive
                      ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-soft-fg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`
                }
              >
                Weekly
              </NavLink>
              <button
                type="button"
                onClick={openTimerDrawer}
                aria-label="Open workout timer"
                className="rounded-lg bg-[var(--bg-elevated)] p-2 text-[var(--accent-primary)]"
              >
                <Timer className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  void updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })
                }
                aria-label="Toggle color theme"
                className="rounded-lg bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)]"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
              <NavLink
                to="/settings"
                aria-label="Settings"
                className={({ isActive }) =>
                  `rounded-lg p-2 ${
                    isActive
                      ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-soft-fg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`
                }
              >
                <Settings className="h-4 w-4" />
              </NavLink>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 md:px-8 md:py-8">
            {settings.isDemoDataLoaded && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--status-partial-border)] bg-[var(--status-partial-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-partial-fg)]">
                <span>
                  Sample Demo Data (Weeks 1–6) is currently loaded for preview & testing.
                </span>
                <NavLink
                  to="/settings"
                  className="underline font-semibold hover:opacity-80"
                >
                  Manage in Settings
                </NavLink>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="pb-safe fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5">
          {MOBILE_BOTTOM_TABS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'font-semibold text-[var(--accent-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <FloatingTimerDock />
      <ExerciseCueDrawer />
    </div>
  );
};
