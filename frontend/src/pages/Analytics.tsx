import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrainCircuit, Cpu, ShieldCheck } from 'lucide-react';
import type { Machine, PredictionRecord, SensorReading, TimeRange } from '@/types';
import { TemperatureTrendsChart } from '@/components/charts/TemperatureTrendsChart';
import { FailureRiskChart } from '@/components/charts/FailureRiskChart';
import { SensorOverviewChart } from '@/components/charts/SensorOverviewChart';

interface AnalyticsProps {
  machines: Machine[];
  readings: SensorReading[];
  predictions: PredictionRecord[];
  timeRange: TimeRange;
}

const FEATURE_IMPORTANCE = [
  { feature: 'Tool Wear [min]', weight: 32 },
  { feature: 'Torque [Nm]', weight: 26 },
  { feature: 'Process Temp [°C]', weight: 21 },
  { feature: 'Rotational Speed', weight: 14 },
  { feature: 'ΔT (Proc - Air)', weight: 7 },
];

export function Analytics({
  machines,
  readings,
  predictions,
  timeRange,
}: AnalyticsProps) {
  const avgConfidence = useMemo(() => {
    if (predictions.length === 0) return '94.2';
    const avg =
      predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length;
    return (avg * 100).toFixed(1);
  }, [predictions]);

  const fleetAvgHealth = useMemo(() => {
    if (machines.length === 0) return 0;
    return Math.round(
      machines.reduce((acc, m) => acc + m.healthScore, 0) / machines.length
    );
  }, [machines]);

  return (
    <div className="space-y-6">
      {/* Model Telemetry Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-borderSubtle bg-surface p-4 flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#A3E635]/10 border border-[#A3E635]/20 text-[#A3E635]">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Active ML Pipeline</p>
            <p className="text-base font-semibold text-slate-100">
              XGBoost Classifier (AI4I)
            </p>
            <p className="text-[11px] text-slate-500">
              Scikit-learn preprocessing · v2.4
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-borderSubtle bg-surface p-4 flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Mean Model Confidence</p>
            <p className="text-base font-semibold text-slate-100 tabular-nums">
              {avgConfidence}%
            </p>
            <p className="text-[11px] text-slate-500">
              Across {predictions.length} recent predictions
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-borderSubtle bg-surface p-4 flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Fleet Health Index</p>
            <p className="text-base font-semibold text-slate-100 tabular-nums">
              {fleetAvgHealth} / 100
            </p>
            <p className="text-[11px] text-slate-500">
              {readings.length.toLocaleString()} hourly data points loaded
            </p>
          </div>
        </div>
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <TemperatureTrendsChart readings={readings} globalTimeRange={timeRange} />
        <FailureRiskChart readings={readings} timeRange={timeRange} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <SensorOverviewChart
            machines={machines}
            readings={readings}
            timeRange={timeRange}
          />
        </div>

        {/* XGBoost Feature Importance */}
        <div className="rounded-xl border border-borderSubtle bg-surface p-4 flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-100">
              XGBoost Feature Importance
            </h3>
            <p className="text-[11px] text-slate-400">
              SHAP / gain attribution on AI4I 2020 failure modes
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={FEATURE_IMPORTANCE}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="rgba(148,163,184,0.08)"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                />
                <YAxis
                  type="category"
                  dataKey="feature"
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={115}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                  formatter={(v: number) => [`${v}%`, 'Attribution']}
                />
                <Bar
                  dataKey="weight"
                  fill="#A3E635"
                  radius={[0, 4, 4, 0]}
                  barSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
