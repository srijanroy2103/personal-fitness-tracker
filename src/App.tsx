import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ProgramProvider, useProgram } from './context/ProgramContext';
import { ThemeProvider } from './context/ThemeContext';
import { DashboardPage } from './pages/DashboardPage';
import { MeasurementsPage } from './pages/MeasurementsPage';
import { PlansLibraryPage } from './pages/PlansLibraryPage';
import { SettingsPage } from './pages/SettingsPage';
import { TodayPage } from './pages/TodayPage';
import { TrackerPage } from './pages/TrackerPage';
import { WeeklySummaryPage } from './pages/WeeklySummaryPage';

const AppRoutes: React.FC = () => {
  const { isReady } = useProgram();

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-sm font-semibold text-[var(--text-muted)]">
        Loading 90-Day Fitness Tracker...
      </div>
    );
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<TodayPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/tracker" element={<TrackerPage />} />
        <Route path="/weekly" element={<WeeklySummaryPage />} />
        <Route path="/plans" element={<PlansLibraryPage />} />
        <Route path="/measurements" element={<MeasurementsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <ProgramProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </ProgramProvider>
    </ThemeProvider>
  );
}

export default App;
