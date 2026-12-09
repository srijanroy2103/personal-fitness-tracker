import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ThemeMode } from '../types/program';

export interface ThemeChartTokens {
  grid: string;
  axis: string;
  tooltipBg: string;
  tooltipBorder: string;
  textPrimary: string;
  textSecondary: string;
  series1: string;
  series2: string;
  series3: string;
  series4: string;
  band: string;
  yes: string;
  partial: string;
  no: string;
}

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (mode: ThemeMode) => void;
  cycleTheme: () => void;
  chartTokens: ThemeChartTokens;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const LIGHT_CHART_TOKENS: ThemeChartTokens = {
  grid: '#E2E8F0',
  axis: '#475569',
  tooltipBg: '#FFFFFF',
  tooltipBorder: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#334155',
  series1: '#0D9488',
  series2: '#2563EB',
  series3: '#D97706',
  series4: '#9333EA',
  band: 'rgba(13, 148, 136, 0.12)',
  yes: '#16A34A',
  partial: '#D97706',
  no: '#DC2626',
};

const DARK_CHART_TOKENS: ThemeChartTokens = {
  grid: '#1E293B',
  axis: '#94A3B8',
  tooltipBg: '#111827',
  tooltipBorder: '#334155',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  series1: '#2DD4BF',
  series2: '#60A5FA',
  series3: '#FBBF24',
  series4: '#C084FC',
  band: 'rgba(45, 212, 191, 0.14)',
  yes: '#34D399',
  partial: '#FBBF24',
  no: '#F87171',
};

function readInitialTheme(): ThemeMode {
  if (typeof localStorage === 'undefined') return 'system';
  const stored = localStorage.getItem('pft_theme');
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return 'system';
}

function resolveSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyThemeToDom(resolved: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (resolved === 'dark') {
    root.classList.add('dark');
    root.setAttribute('data-theme', 'dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.setAttribute('data-theme', 'light');
    root.style.colorScheme = 'light';
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', resolved === 'dark' ? '#090D16' : '#F8FAFC');
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);
  const [systemDark, setSystemDark] = useState<boolean>(resolveSystemDark);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mql.addEventListener('change', listener);
    return () => mql.removeEventListener('change', listener);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    applyThemeToDom(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem('pft_theme', mode);
    } catch {
      // ignore storage failure
    }
  }, []);

  const cycleTheme = useCallback(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      cycleTheme,
      chartTokens: resolvedTheme === 'dark' ? DARK_CHART_TOKENS : LIGHT_CHART_TOKENS,
    }),
    [theme, resolvedTheme, setTheme, cycleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
