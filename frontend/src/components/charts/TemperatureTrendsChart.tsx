import { useMemo, useState } from 'react';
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
import { Thermometer } from 'lucide-react';
import type { SensorReading, TimeRange } from '@/types';
import { buildMultiMachineSeries, MACHINE_COLORS } from './chartHelpers';
import { cn } from '@/lib/utils';

interface TemperatureTrendsChartProps {
  readings: SensorReading[];
  globalTimeRange: TimeRange;
}

const RANGES: TimeRange[] = ['24H', '7D', '30D', 'ALL'];

export function TemperatureTrendsChart({
  readings,
  globalTimeRange,
}: TemperatureTrendsChartProps) {
  const [localRange, setLocalRange] = useState<TimeRange | null>(null);
  const activeRange = localRange ?? globalTimeRange;

  const data = useMemo(
    () => buildMultiMachineSeries(readings, 'temperature', activeRange),
    [readings, activeRange]
  );

  return (
    <div className="rounded-xl border border-borderSubtle bg-surface p-4 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400">
            <Thermometer className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Temperature Trends
            </h3>
            <p className="text-[11px] text-slate-400">
              Spindle & process temperature (°C) across CNC fleet
            </p>
          </div>
        </div>

        <div className="inline-flex items-center rounded-md border border-borderSubtle bg-canvas p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setLocalRange(r)}
              className={cn(
                'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                activeRange === r
                  ? 'bg-elevated text-[#A3E635]'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              {r === 'ALL' ? 'All' : r}
            </button>
          ))}
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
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
              domain={[58, 95]}
              unit="°C"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                borderRadius: '8px',
                fontSize: '12px',
                color: 'var(--text-primary)',
              }}
              formatter={(value: number) => [`${value.toFixed(1)}°C`, undefined]}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
            {Object.entries(MACHINE_COLORS).map(([id, color]) => (
              <Line
                key={id}
                type="monotone"
                dataKey={id}
                name={id}
                stroke={color}
                strokeWidth={id === 'CNC-003' ? 2.2 : 1.75}
                dot={false}
                activeDot={{ r: 4 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
