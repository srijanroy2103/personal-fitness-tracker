import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Flame, Footprints, Scale, Target, TrendingDown } from 'lucide-react';
import { Card, PhaseBadge } from '../components/UiPrimitives';
import { useProgram } from '../context/ProgramContext';
import { useTheme } from '../context/ThemeContext';
import { formatDisplayDate } from '../utils/calculations';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { calendar, logsByDay, weeklySummaries, dashboardMetrics } = useProgram();
  const { chartTokens } = useTheme();

  const chartData = useMemo(() => {
    let cumulativeKm = 0;
    return weeklySummaries.map((w) => {
      cumulativeKm = Number((cumulativeKm + w.totalRunDistKm).toFixed(2));
      return {
        name: `W${w.week}`,
        weekLabel: `Week ${w.week}`,
        adherencePct: Number(w.adherencePct.toFixed(1)),
        runKm: w.totalRunDistKm,
        targetKm: w.targetRunKm,
        cumulativeKm,
        avgWeight: w.avgWeightKg,
        avgSleep: w.avgSleepHrs,
      };
    });
  }, [weeklySummaries]);

  const kpiCards = [
    {
      label: 'Program Day (Today)',
      value: dashboardMetrics.programStatus.label,
      sub: '98-day master timeline',
      icon: Flame,
    },
    {
      label: 'Current Phase (Today)',
      value: dashboardMetrics.programStatus.phaseLabel,
      sub: '4-phase progressive overload',
      icon: Target,
    },
    {
      label: 'Workouts Completed',
      value: `${dashboardMetrics.totalWorkoutsDone} / 84`,
      sub: 'Yes = 1 · Partial = 0.5',
      icon: CheckCircle2,
    },
    {
      label: 'Overall Adherence',
      value: `${dashboardMetrics.overallAdherencePct.toFixed(1)}%`,
      sub: `Streak: ${dashboardMetrics.currentStreak}d (Best ${dashboardMetrics.bestStreak}d)`,
      icon: CheckCircle2,
    },
    {
      label: 'Total Distance Run',
      value: `${dashboardMetrics.totalRunDistKm.toFixed(1)} km`,
      sub: `Longest run: ${dashboardMetrics.longestRunKm.toFixed(1)} / 10 km`,
      icon: Footprints,
    },
    {
      label: 'Starting Weight',
      value: `${dashboardMetrics.startingWeightKg.toFixed(1)} kg`,
      sub: 'Day 0 / Profile baseline',
      icon: Scale,
    },
    {
      label: 'Latest Logged Weight',
      value:
        dashboardMetrics.latestLoggedWeightKg !== null
          ? `${dashboardMetrics.latestLoggedWeightKg.toFixed(1)} kg`
          : '—',
      sub: 'From Daily Tracker & Checkpoints',
      icon: Scale,
    },
    {
      label: 'Weight Change',
      value:
        dashboardMetrics.weightChangeKg !== null
          ? `${dashboardMetrics.weightChangeKg > 0 ? '+' : ''}${dashboardMetrics.weightChangeKg.toFixed(1)} kg`
          : '—',
      sub: 'Latest vs Starting Weight',
      icon: TrendingDown,
    },
  ];

  const tooltipStyle: React.CSSProperties = {
    backgroundColor: chartTokens.tooltipBg,
    borderColor: chartTokens.tooltipBorder,
    borderRadius: '12px',
    color: chartTokens.textPrimary,
    fontSize: '12px',
    boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            90-Day Progress Dashboard
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Live synthesis of adherence, 10K mileage build, sleep recovery, body weight, and 6 core
            goals.
          </p>
        </div>
        {dashboardMetrics.programStatus.currentPhase && (
          <PhaseBadge phase={dashboardMetrics.programStatus.currentPhase} />
        )}
      </div>

      {/* 8 Dashboard KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                <span>{kpi.label}</span>
                <Icon className="h-4 w-4 text-[var(--accent-primary)]" />
              </div>
              <div className="tabular-nums mt-1.5 text-xl font-extrabold text-[var(--text-primary)]">
                {kpi.value}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">{kpi.sub}</div>
            </Card>
          );
        })}
      </div>

      {/* 98-Day Consistency Heatmap */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              98-Day Consistency Heatmap
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              14 weeks × 7 days · Click any day tile to open & edit in Daily Tracker.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-xs"
                style={{ backgroundColor: 'var(--status-yes-bg)', border: '1px solid var(--status-yes-border)' }}
              />
              Yes
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-xs"
                style={{ backgroundColor: 'var(--status-partial-bg)', border: '1px solid var(--status-partial-border)' }}
              />
              Partial
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-xs"
                style={{ backgroundColor: 'var(--status-no-bg)', border: '1px solid var(--status-no-border)' }}
              />
              No
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-xs"
                style={{ backgroundColor: 'var(--status-rest-bg)' }}
              />
              Rest
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-[var(--border-strong)] bg-[var(--bg-elevated)]" />
              Upcoming / Unlogged
            </span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto pb-1">
          <div className="grid min-w-[540px] grid-cols-14 gap-1.5">
            {weeklySummaries.map((weekRow) => (
              <div key={weekRow.week} className="space-y-1.5">
                <div className="tabular-nums text-center text-[10px] font-bold text-[var(--text-muted)]">
                  W{weekRow.week}
                </div>
                {weekRow.days.map((d) => {
                  const log = logsByDay.get(d.day);
                  let bg = 'var(--bg-elevated)';
                  let fg = 'var(--text-muted)';
                  let border = 'var(--border-subtle)';
                  if (log?.completed === 'Yes') {
                    bg = 'var(--status-yes-bg)';
                    fg = 'var(--status-yes-fg)';
                    border = 'var(--status-yes-border)';
                  } else if (log?.completed === 'Partial') {
                    bg = 'var(--status-partial-bg)';
                    fg = 'var(--status-partial-fg)';
                    border = 'var(--status-partial-border)';
                  } else if (log?.completed === 'No') {
                    bg = 'var(--status-no-bg)';
                    fg = 'var(--status-no-fg)';
                    border = 'var(--status-no-border)';
                  } else if (d.category === 'rest') {
                    bg = 'var(--status-rest-bg)';
                    fg = 'var(--status-rest-fg)';
                  }

                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => navigate(`/tracker?day=${d.day}`)}
                      title={`Day ${d.day} (${formatDisplayDate(d.date, 'withWeekday')}) · ${d.workoutType} · ${log?.completed ?? (d.category === 'rest' ? 'Rest' : 'Unlogged')}`}
                      style={{ backgroundColor: bg, color: fg, borderColor: border }}
                      className="tabular-nums flex h-7 w-full items-center justify-center rounded-md border text-[10px] font-bold transition-transform hover:scale-105"
                    >
                      {d.day}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* 4 Interactive Theme-Aware Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Chart 1: Weekly Adherence % */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Weekly Adherence %
              </h3>
              <p className="text-xs text-[var(--text-muted)]">Target threshold: 80% per week</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTokens.grid} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: chartTokens.axis, fontSize: 11 }}
                  axisLine={{ stroke: chartTokens.grid }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: chartTokens.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(val) => [`${val ?? '—'}%`, 'Adherence']}
                  labelFormatter={(lbl) => String(lbl)}
                />
                <ReferenceLine
                  y={80}
                  stroke={chartTokens.series3}
                  strokeDasharray="4 4"
                  label={{
                    value: '80% target',
                    position: 'insideTopRight',
                    fill: chartTokens.series3,
                    fontSize: 11,
                  }}
                />
                <Bar
                  dataKey="adherencePct"
                  fill={chartTokens.series1}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 2: Weekly & Cumulative Running Distance */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Weekly & Cumulative Running Distance (km)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Logged weekly km (bars) vs planned target (dashed) & cumulative km (line)
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTokens.grid} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: chartTokens.axis, fontSize: 11 }}
                  axisLine={{ stroke: chartTokens.grid }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: chartTokens.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="km"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: chartTokens.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  yAxisId="left"
                  dataKey="runKm"
                  name="Actual Weekly (km)"
                  fill={chartTokens.series1}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={24}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="targetKm"
                  name="Plan Target (km)"
                  stroke={chartTokens.series3}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="cumulativeKm"
                  name="Cumulative (km)"
                  stroke={chartTokens.series2}
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 3: Average Weight Trend */}
        <Card className="p-5">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Average Weight Trend (kg)
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Sparse-aware weekly averages (empty days are ignored, never averaged as 0)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTokens.grid} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: chartTokens.axis, fontSize: 11 }}
                  axisLine={{ stroke: chartTokens.grid }}
                  tickLine={false}
                />
                <YAxis
                  domain={['dataMin - 2', 'dataMax + 2']}
                  tick={{ fill: chartTokens.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [`${v ?? '—'} kg`, 'Avg Weight']}
                />
                <Line
                  type="monotone"
                  dataKey="avgWeight"
                  stroke={chartTokens.series4}
                  strokeWidth={2.5}
                  connectNulls
                  dot={{ r: 4, fill: chartTokens.series4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 4: Average Sleep Hours per Week */}
        <Card className="p-5">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Average Sleep Hours per Week
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Target recovery band: 7.0 – 8.0 hrs/night
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTokens.grid} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: chartTokens.axis, fontSize: 11 }}
                  axisLine={{ stroke: chartTokens.grid }}
                  tickLine={false}
                />
                <YAxis
                  domain={[4, 10]}
                  tick={{ fill: chartTokens.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [`${v ?? '—'} hrs`, 'Avg Sleep']}
                />
                <ReferenceArea
                  y1={7}
                  y2={8}
                  fill={chartTokens.band}
                  ifOverflow="extendDomain"
                />
                <ReferenceLine y={7} stroke={chartTokens.series1} strokeDasharray="3 3" />
                <Area
                  type="monotone"
                  dataKey="avgSleep"
                  stroke={chartTokens.series2}
                  fill={chartTokens.band}
                  strokeWidth={2.5}
                  connectNulls
                  dot={{ r: 3.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Interactive 6-Goal Tracker */}
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              6-Goal Transformation Tracker
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Live progress computed directly from Daily Tracker, Wednesday chest adherence, running
              logs, and body measurements.
            </p>
          </div>
          <span className="tabular-nums text-xs font-semibold text-[var(--text-muted)]">
            {calendar.length} days mapped
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {dashboardMetrics.goalItems.map((g) => (
            <div
              key={g.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{g.label}</h3>
                  <span
                    className="tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold"
                    style={
                      g.achieved
                        ? {
                            backgroundColor: 'var(--status-yes-bg)',
                            color: 'var(--status-yes-fg)',
                          }
                        : {
                            backgroundColor: 'var(--accent-soft-bg)',
                            color: 'var(--accent-soft-fg)',
                          }
                    }
                  >
                    {g.progressPct}%
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">{g.target}</p>
              </div>

              <div className="mt-3 space-y-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                    style={{ width: `${g.progressPct}%` }}
                  />
                </div>
                <div className="tabular-nums text-xs font-semibold text-[var(--text-primary)]">
                  {g.statusText}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">{g.howToCheck}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
