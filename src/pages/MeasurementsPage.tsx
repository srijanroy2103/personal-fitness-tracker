import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Camera, Info, Ruler, SplitSquareHorizontal, Trash2, Upload } from 'lucide-react';
import { Card } from '../components/UiPrimitives';
import { useProgram } from '../context/ProgramContext';
import { useTheme } from '../context/ThemeContext';
import { PROGRAM_DATA } from '../data/programData';
import type { MeasurementMetricKey } from '../utils/calculations';
import { formatDisplayDate } from '../utils/calculations';

const METRIC_FIELDS: Array<{
  key: MeasurementMetricKey;
  label: string;
  unit: string;
}> = [
  { key: 'weightKg', label: 'Weight', unit: 'kg' },
  { key: 'chestCm', label: 'Chest', unit: 'cm' },
  { key: 'waistCm', label: 'Waist', unit: 'cm' },
  { key: 'hipsCm', label: 'Hips', unit: 'cm' },
  { key: 'rightArmCm', label: 'R.Arm', unit: 'cm' },
  { key: 'leftArmCm', label: 'L.Arm', unit: 'cm' },
  { key: 'rightThighCm', label: 'R.Thigh', unit: 'cm' },
  { key: 'leftThighCm', label: 'L.Thigh', unit: 'cm' },
];

export const MeasurementsPage: React.FC = () => {
  const {
    measurementProgress,
    photos,
    updateMeasurement,
    addProgressPhoto,
    deleteProgressPhoto,
  } = useProgram();
  const { chartTokens } = useTheme();

  const [selectedCheckpointId, setSelectedCheckpointId] = useState<string>('day-0');
  const [compareBeforeId, setCompareBeforeId] = useState<string>('day-0');
  const [compareAfterId, setCompareAfterId] = useState<string>('day-42');
  const [compareAngle, setCompareAngle] = useState<'front' | 'side' | 'back'>('front');
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const chartData = useMemo(() => {
    return measurementProgress.checkpoints.map((cp) => ({
      name: `D${cp.dayOffset}`,
      label: cp.label,
      waist: cp.entry?.waistCm ?? null,
      chest: cp.entry?.chestCm ?? null,
      hips: cp.entry?.hipsCm ?? null,
      arm: cp.entry?.rightArmCm ?? null,
      thigh: cp.entry?.rightThighCm ?? null,
    }));
  }, [measurementProgress.checkpoints]);

  const photosForSelected = useMemo(
    () => photos.filter((p) => p.checkpointId === selectedCheckpointId),
    [photos, selectedCheckpointId]
  );

  const beforePhoto = useMemo(
    () => photos.find((p) => p.checkpointId === compareBeforeId && p.angle === compareAngle),
    [photos, compareBeforeId, compareAngle]
  );

  const afterPhoto = useMemo(
    () => photos.find((p) => p.checkpointId === compareAfterId && p.angle === compareAngle),
    [photos, compareAfterId, compareAngle]
  );

  const handleNumericInput = (
    checkpointId: string,
    key: MeasurementMetricKey,
    raw: string
  ) => {
    const val = raw === '' ? null : Number(raw);
    void updateMeasurement(checkpointId, { [key]: val });
  };

  const handlePhotoUpload = async (
    angle: 'front' | 'side' | 'back',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      await addProgressPhoto(selectedCheckpointId, angle, file);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not store photo.');
    } finally {
      e.target.value = '';
    }
  };

  const tooltipStyle: React.CSSProperties = {
    backgroundColor: chartTokens.tooltipBg,
    borderColor: chartTokens.tooltipBorder,
    borderRadius: '12px',
    color: chartTokens.textPrimary,
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Body Measurements & Progress Vault
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          8 bi-weekly checkpoints (Day 0 to Day 98). Live deltas compare the latest logged
          checkpoint against Day 0 Baseline.
        </p>
      </div>

      {/* Live Delta Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {METRIC_FIELDS.map((field) => {
          const delta = measurementProgress.deltasFromBaseline[field.key];
          const latest = measurementProgress.latestValues[field.key];
          return (
            <Card key={field.key} className="p-3.5">
              <div className="text-[11px] font-bold text-[var(--text-muted)]">{field.label}</div>
              <div className="tabular-nums mt-1 text-base font-extrabold text-[var(--text-primary)]">
                {latest !== null ? `${latest.toFixed(1)} ${field.unit}` : '—'}
              </div>
              <div className="tabular-nums mt-1 text-xs font-bold">
                {delta !== null ? (
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px]"
                    style={{
                      backgroundColor:
                        delta === 0
                          ? 'var(--bg-elevated)'
                          : (field.key === 'waistCm' || field.key === 'weightKg' || field.key === 'hipsCm'
                              ? delta < 0
                              : delta > 0)
                          ? 'var(--status-yes-bg)'
                          : 'var(--status-partial-bg)',
                      color:
                        delta === 0
                          ? 'var(--text-muted)'
                          : (field.key === 'waistCm' || field.key === 'weightKg' || field.key === 'hipsCm'
                              ? delta < 0
                              : delta > 0)
                          ? 'var(--status-yes-fg)'
                          : 'var(--status-partial-fg)',
                    }}
                  >
                    {delta > 0 ? '+' : ''}
                    {delta.toFixed(1)} {field.unit}
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    vs Day 0: —
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Multi-Metric Body Measurements Trend Chart */}
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Body Measurements Trend (cm)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Waist, Chest, Hips, Right Arm, and Right Thigh across checkpoints
            </p>
          </div>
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
                domain={['auto', 'auto']}
                tick={{ fill: chartTokens.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type="monotone"
                dataKey="waist"
                name="Waist (cm)"
                stroke={chartTokens.series1}
                strokeWidth={2.5}
                connectNulls
                dot={{ r: 3.5 }}
              />
              <Line
                type="monotone"
                dataKey="chest"
                name="Chest (cm)"
                stroke={chartTokens.series2}
                strokeWidth={2}
                connectNulls
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="hips"
                name="Hips (cm)"
                stroke={chartTokens.series3}
                strokeWidth={2}
                connectNulls
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="thigh"
                name="R.Thigh (cm)"
                stroke={chartTokens.series4}
                strokeWidth={2}
                connectNulls
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* 8 Bi-Weekly Checkpoints Input Cards (Mobile) & Table (Desktop) */}
      <div className="space-y-3 md:hidden">
        {measurementProgress.checkpoints.map((cp) => (
          <Card key={cp.checkpointId} className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--text-primary)]">{cp.label}</h3>
                <p className="tabular-nums text-xs text-[var(--text-muted)]">
                  {formatDisplayDate(cp.date, 'medium')}
                </p>
              </div>
              <select
                aria-label={`Photos taken for ${cp.label}`}
                value={cp.entry?.photosTaken ?? ''}
                onChange={(e) =>
                  void updateMeasurement(cp.checkpointId, {
                    photosTaken: e.target.value === '' ? null : (e.target.value as 'Yes' | 'No'),
                  })
                }
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold"
              >
                <option value="">Photos?</option>
                <option value="Yes">Photos: Yes</option>
                <option value="No">Photos: No</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {METRIC_FIELDS.map((field) => (
                <label key={field.key} className="block text-[11px] font-semibold text-[var(--text-muted)]">
                  {field.label} ({field.unit})
                  <input
                    type="number"
                    step="0.1"
                    value={cp.entry?.[field.key] ?? ''}
                    onChange={(e) => handleNumericInput(cp.checkpointId, field.key, e.target.value)}
                    className="tabular-nums mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                  />
                </label>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Card className="hidden overflow-hidden md:block">
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 flex items-center gap-2">
          <Ruler className="h-4 w-4 text-[var(--accent-primary)]" />
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Bi-Weekly Checkpoint Log (Every 14 Days)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-3 py-3">Checkpoint</th>
                <th className="px-3 py-3">Date</th>
                {METRIC_FIELDS.map((f) => (
                  <th key={f.key} className="px-2 py-3">
                    {f.label} ({f.unit})
                  </th>
                ))}
                <th className="px-3 py-3">Photos?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {measurementProgress.checkpoints.map((cp) => (
                <tr key={cp.checkpointId} className="hover:bg-[var(--bg-elevated)]/40">
                  <td className="px-3 py-2.5 font-bold whitespace-nowrap text-[var(--text-primary)]">
                    {cp.label}
                  </td>
                  <td className="tabular-nums px-3 py-2.5 whitespace-nowrap text-[var(--text-muted)]">
                    {formatDisplayDate(cp.date, 'medium')}
                  </td>
                  {METRIC_FIELDS.map((f) => (
                    <td key={f.key} className="px-2 py-2">
                      <input
                        type="number"
                        step="0.1"
                        aria-label={`${cp.label} ${f.label}`}
                        value={cp.entry?.[f.key] ?? ''}
                        onChange={(e) => handleNumericInput(cp.checkpointId, f.key, e.target.value)}
                        className="tabular-nums w-18 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                    </td>
                  ))}
                  <td className="px-3 py-2">
                    <select
                      aria-label={`${cp.label} photos taken`}
                      value={cp.entry?.photosTaken ?? ''}
                      onChange={(e) =>
                        void updateMeasurement(cp.checkpointId, {
                          photosTaken:
                            e.target.value === '' ? null : (e.target.value as 'Yes' | 'No'),
                        })
                      }
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs font-semibold"
                    >
                      <option value="">—</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Private Local Progress Photo Vault + Before/After Comparison Slider */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-[var(--accent-primary)]" />
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Private Local Photo Vault
              </h2>
            </div>
            <select
              aria-label="Select checkpoint for photo upload"
              value={selectedCheckpointId}
              onChange={(e) => setSelectedCheckpointId(e.target.value)}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              {measurementProgress.checkpoints.map((cp) => (
                <option key={cp.checkpointId} value={cp.checkpointId}>
                  {cp.label}
                </option>
              ))}
            </select>
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Photos are compressed client-side and stored 100% locally in your browser&apos;s
            IndexedDB (never uploaded to external servers).
          </p>

          {uploadError && (
            <p className="mt-2 rounded-lg bg-[var(--status-no-bg)] px-3 py-2 text-xs font-semibold text-[var(--status-no-fg)]">
              {uploadError}
            </p>
          )}

          <div className="mt-4 grid grid-cols-3 gap-3">
            {(['front', 'side', 'back'] as const).map((angle) => {
              const photo = photosForSelected.find((p) => p.angle === angle);
              return (
                <div
                  key={angle}
                  className="flex flex-col items-center justify-between rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-2.5 text-center"
                >
                  <span className="text-xs font-bold uppercase text-[var(--text-secondary)]">
                    {angle}
                  </span>

                  {photo ? (
                    <div className="relative mt-2 w-full">
                      <img
                        src={photo.dataUrl}
                        alt={`${selectedCheckpointId} ${angle}`}
                        className="h-32 w-full rounded-lg object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => void deleteProgressPhoto(photo.id)}
                        aria-label={`Delete ${angle} photo`}
                        className="absolute top-1 right-1 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="mt-3 mb-2 flex cursor-pointer flex-col items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                      <Upload className="h-5 w-5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handlePhotoUpload(angle, e)}
                      />
                    </label>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Before / After Comparison Slider */}
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <SplitSquareHorizontal className="h-4 w-4 text-[var(--accent-primary)]" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Before / After Comparison Slider
            </h2>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <select
              aria-label="Before checkpoint"
              value={compareBeforeId}
              onChange={(e) => setCompareBeforeId(e.target.value)}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-1.5 text-xs font-semibold"
            >
              {measurementProgress.checkpoints.map((cp) => (
                <option key={cp.checkpointId} value={cp.checkpointId}>
                  Before: D{cp.dayOffset}
                </option>
              ))}
            </select>
            <select
              aria-label="After checkpoint"
              value={compareAfterId}
              onChange={(e) => setCompareAfterId(e.target.value)}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-1.5 text-xs font-semibold"
            >
              {measurementProgress.checkpoints.map((cp) => (
                <option key={cp.checkpointId} value={cp.checkpointId}>
                  After: D{cp.dayOffset}
                </option>
              ))}
            </select>
            <select
              aria-label="Comparison angle"
              value={compareAngle}
              onChange={(e) => setCompareAngle(e.target.value as 'front' | 'side' | 'back')}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-1.5 text-xs font-semibold"
            >
              <option value="front">Front</option>
              <option value="side">Side</option>
              <option value="back">Back</option>
            </select>
          </div>

          {beforePhoto && afterPhoto ? (
            <div className="mt-4 space-y-2">
              <div className="relative h-64 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
                <img
                  src={afterPhoto.dataUrl}
                  alt="After progress"
                  className="absolute inset-0 h-full w-full object-contain"
                />
                <img
                  src={beforePhoto.dataUrl}
                  alt="Before progress"
                  className="absolute inset-0 h-full w-full object-contain"
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                />
                <div
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow"
                  style={{ left: `${sliderPos}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sliderPos}
                onChange={(e) => setSliderPos(Number(e.target.value))}
                aria-label="Before and after slider position"
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>
          ) : (
            <div className="mt-4 flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center text-xs text-[var(--text-muted)]">
              Upload matching {compareAngle} photos for both selected checkpoints to activate the
              interactive comparison slider.
            </div>
          )}
        </Card>
      </div>

      {/* How to Measure Reference Guide */}
      <Card className="p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Info className="h-4 w-4 text-[var(--accent-primary)]" />
          How to Measure (Consistency Matters More Than Exact Spot)
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {PROGRAM_DATA.howToMeasure.map((item) => (
            <div
              key={item.area}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs"
            >
              <div className="font-bold text-[var(--text-primary)]">{item.area}</div>
              <p className="mt-1 text-[var(--text-secondary)]">{item.instruction}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
