import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Sliders } from 'lucide-react';
import type { Machine, SensorReading, TimeRange } from '@/types';
import { buildMultiMachineSeries, MACHINE_COLORS } from './chartHelpers';
import { cn } from '@/lib/utils';

interface SensorOverviewChartProps {
  machines: Machine[];
  readings: SensorReading[];
  timeRange: TimeRange;
}

type SensorMetric = 'rpm' | 'torque' | 'toolWear';

const METRIC_META: Record<
  SensorMetric,
  { label: string; unit: string; color: string }
> = {
  rpm: { label: 'RPM', unit: 'rpm', color: '#38BDF8' },
  torque: { label: 'Torque', unit: 'Nm', color: '#F59E0B' },
  toolWear: { label: 'Tool Wear', unit: 'min', color: '#A3E635' },
};

export function SensorOverviewChart({
  machines,
  readings,
  timeRange,
}: SensorOverviewChartProps) {
  const [viewMode, setViewMode] = useState<'comparison' | 'trend'>('comparison');
  const [metric, setMetric] = useState<SensorMetric>('rpm');

  const snapshotData = useMemo(
    () =>
      machines.map((m) => ({
        id: m.id,
        rpm: m.rpm,
        rpmScaled: Math.round(m.rpm / 10),
        torque: m.torque,
        toolWear: m.toolWear,
      })),
    [machines]
  );

  const trendData = useMemo(
    () => buildMultiMachineSeries(readings, metric, timeRange),
    [readings, metric, timeRange]
  );

  return (
    <div className="rounded-xl border border-borderSubtle bg-surface p-4 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Sensor Overview
            </h3>
            <p className="text-[11px] text-slate-400">
              {viewMode === 'comparison'
                ? 'Live RPM (÷10), Torque (Nm) & Tool Wear (min) per unit'
                : `${METRIC_META[metric].label} progression over selected window`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'trend' && (
            <div className="inline-flex items-center rounded-md border border-borderSubtle bg-canvas p-0.5">
              {(Object.keys(METRIC_META) as SensorMetric[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMetric(k)}
                  className={cn(
                    'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                    metric === k
                      ? 'bg-elevated text-[#A3E635]'
                      : 'text-slate-400 hover:text-slate-200'
                  )}
                >
                  {METRIC_META[k].label}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex items-center rounded-md border border-borderSubtle bg-canvas p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('comparison')}
              className={cn(
                'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                viewMode === 'comparison'
                  ? 'bg-elevated text-sky-400'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              Fleet Snapshot
            </button>
            <button
              type="button"
              onClick={() => setViewMode('trend')}
              className={cn(
                'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                viewMode === 'trend'
                  ? 'bg-elevated text-sky-400'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              Time Trend
            </button>
          </div>
        </div>
      </div>

      <div className="h-64 w-full">
        {viewMode === 'comparison' ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={snapshotData}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 3" />
              <XAxis
                dataKey="id"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                }}
                formatter={(value: number, name: string) => {
                  if (name === 'RPM (×10)') return [`${value * 10} rpm`, 'RPM'];
                  if (name === 'Torque (Nm)') return [`${value} Nm`, 'Torque'];
                  return [`${value} min`, 'Tool Wear'];
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Bar
                dataKey="rpmScaled"
                name="RPM (×10)"
                fill="#38BDF8"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="torque"
                name="Torque (Nm)"
                fill="#F59E0B"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="toolWear"
                name="Tool Wear (min)"
                fill="#A3E635"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={trendData}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                }}
                formatter={(value: number) => [
                  `${value} ${METRIC_META[metric].unit}`,
                  undefined,
                ]}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              {Object.entries(MACHINE_COLORS).map(([id, color]) => (
                <Line
                  key={id}
                  type="monotone"
                  dataKey={id}
                  name={id}
                  stroke={color}
                  strokeWidth={1.8}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
