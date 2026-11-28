import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ShieldAlert } from 'lucide-react';
import type { SensorReading, TimeRange } from '@/types';
import { buildMultiMachineSeries, MACHINE_COLORS } from './chartHelpers';
import { cn } from '@/lib/utils';

interface FailureRiskChartProps {
  readings: SensorReading[];
  timeRange: TimeRange;
}

const MACHINES = ['ALL', 'CNC-001', 'CNC-002', 'CNC-003', 'CNC-004'] as const;

export function FailureRiskChart({ readings, timeRange }: FailureRiskChartProps) {
  const [selectedMachine, setSelectedMachine] =
    useState<(typeof MACHINES)[number]>('ALL');

  const data = useMemo(
    () => buildMultiMachineSeries(readings, 'failureProbability', timeRange),
    [readings, timeRange]
  );

  const visibleIds =
    selectedMachine === 'ALL'
      ? ['CNC-001', 'CNC-002', 'CNC-003', 'CNC-004']
      : [selectedMachine];

  return (
    <div className="rounded-xl border border-borderSubtle bg-surface p-4 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Machine Failure Risk
            </h3>
            <p className="text-[11px] text-slate-400">
              XGBoost failure probability (%) across severity zones
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-md border border-borderSubtle bg-canvas p-0.5">
          {MACHINES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedMachine(m)}
              className={cn(
                'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                selectedMachine === m
                  ? 'bg-elevated text-[#A3E635]'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              {m === 'ALL' ? 'All' : m}
            </button>
          ))}
        </div>
      </div>

      {/* Risk Zone Legend */}
      <div className="flex flex-wrap items-center gap-3 mb-3 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-emerald-500/40 border border-emerald-400/50" />
          0–30% Low
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-amber-500/40 border border-amber-400/50" />
          31–60% Moderate
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-orange-500/40 border border-orange-400/50" />
          61–80% High
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-red-500/40 border border-red-400/50" />
          81–100% Critical
        </span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <ReferenceArea y1={0} y2={30} fill="#10B981" fillOpacity={0.05} />
            <ReferenceArea y1={31} y2={60} fill="#F59E0B" fillOpacity={0.06} />
            <ReferenceArea y1={61} y2={80} fill="#F97316" fillOpacity={0.08} />
            <ReferenceArea y1={81} y2={100} fill="#EF4444" fillOpacity={0.1} />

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
              domain={[0, 100]}
              unit="%"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                borderRadius: '8px',
                fontSize: '12px',
                color: 'var(--text-primary)',
              }}
              formatter={(value: number) => [`${value}%`, undefined]}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />

            {visibleIds.map((id) => (
              <Area
                key={id}
                type="monotone"
                dataKey={id}
                name={id}
                stroke={MACHINE_COLORS[id]}
                fill={MACHINE_COLORS[id]}
                fillOpacity={id === 'CNC-003' ? 0.22 : 0.06}
                strokeWidth={id === 'CNC-003' ? 2.2 : 1.6}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
