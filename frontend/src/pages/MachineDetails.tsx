import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  Cpu,
  Gauge,
  Thermometer,
  Timer,
  Wrench,
} from 'lucide-react';
import type {
  Alert,
  Machine,
  PredictionRecord,
  SensorReading,
  TimeRange,
} from '@/types';
import {
  cn,
  formatShortDate,
  formatTimestamp,
  getProbabilityColor,
  getRiskZoneLabel,
  getStatusColor,
} from '@/lib/utils';
import { AlertsPanel } from '@/components/alerts/AlertsPanel';

interface MachineDetailsProps {
  machine: Machine;
  readings: SensorReading[];
  predictions: PredictionRecord[];
  alerts: Alert[];
  timeRange: TimeRange;
  onBack: () => void;
  onAcknowledgeAlert: (alertId: string) => void;
}

function FailureGauge({ probability }: { probability: number }) {
  const radius = 56;
  const circumference = Math.PI * radius;
  const offset = circumference - (probability / 100) * circumference;

  const strokeColor =
    probability <= 30
      ? '#A3E635'
      : probability <= 60
      ? '#F59E0B'
      : probability <= 80
      ? '#F97316'
      : '#EF4444';

  const zone = getRiskZoneLabel(probability);

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <svg width="160" height="96" viewBox="0 0 160 96" className="overflow-visible">
        <path
          d="M 24 82 A 56 56 0 0 1 136 82"
          fill="none"
          stroke="rgba(148,163,184,0.16)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 24 82 A 56 56 0 0 1 136 82"
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
        <text
          x="80"
          y="68"
          textAnchor="middle"
          className="fill-slate-100 text-2xl font-bold tabular-nums"
          style={{ fontSize: '24px', fontWeight: 700 }}
        >
          {probability}%
        </text>
        <text
          x="80"
          y="86"
          textAnchor="middle"
          className="fill-slate-400 text-[11px]"
          style={{ fontSize: '11px' }}
        >
          Failure Risk
        </text>
      </svg>
      <span className={cn('text-xs font-semibold mt-1', zone.color)}>
        {zone.label}
      </span>
    </div>
  );
}

export function MachineDetails({
  machine,
  readings,
  predictions,
  alerts,
  timeRange,
  onBack,
  onAcknowledgeAlert,
}: MachineDetailsProps) {
  const statusStyles = getStatusColor(machine.status);

  const series = useMemo(() => {
    const machineReadings = readings.filter((r) => r.machineId === machine.id);
    if (machineReadings.length === 0) return [];

    const latestMs = new Date(
      machineReadings[machineReadings.length - 1].timestamp
    ).getTime();
    const cutoffHours =
      timeRange === '24H'
        ? 24
        : timeRange === '7D'
        ? 24 * 7
        : timeRange === '30D'
        ? 24 * 30
        : Infinity;

    const cutoffMs =
      cutoffHours === Infinity ? 0 : latestMs - cutoffHours * 3600 * 1000;

    const filtered = machineReadings.filter(
      (r) => new Date(r.timestamp).getTime() >= cutoffMs
    );

    const maxPts = 48;
    const step = Math.max(1, Math.ceil(filtered.length / maxPts));
    const sampled = filtered.filter((_, idx) => idx % step === 0);
    const last = filtered[filtered.length - 1];
    if (last && sampled[sampled.length - 1]?.id !== last.id) {
      sampled.push(last);
    }

    return sampled.map((r) => {
      const d = new Date(r.timestamp);
      const label =
        timeRange === '24H'
          ? d.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })
          : formatShortDate(r.timestamp);
      return { ...r, label };
    });
  }, [readings, machine.id, timeRange]);

  const machineAlerts = useMemo(
    () => alerts.filter((a) => a.machineId === machine.id),
    [alerts, machine.id]
  );

  const machinePredictions = useMemo(
    () => predictions.filter((p) => p.machineId === machine.id).slice(0, 10),
    [predictions, machine.id]
  );

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-elevated transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Overview
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Model:</span>
          <span className="font-mono text-slate-200">{machine.mlModelVersion}</span>
          <span>·</span>
          <span>AI4I Product Class:</span>
          <span className="font-mono font-semibold text-sky-400">
            Type {machine.ai4iProductType}
          </span>
        </div>
      </div>

      {/* Summary & Gauge Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-borderSubtle bg-surface p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 text-sky-400">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-sky-400">
                    {machine.id}
                  </span>
                  <span className="text-xs text-slate-500">· {machine.location}</span>
                </div>
                <h2 className="text-lg font-semibold text-slate-100 mt-0.5">
                  {machine.name}
                </h2>
                <p className="text-xs text-slate-400">{machine.modelType}</p>
              </div>
            </div>

            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium',
                statusStyles.badge
              )}
            >
              <span className={cn('h-2 w-2 rounded-full', statusStyles.dot)} />
              {machine.status}
            </span>
          </div>

          {/* Health Bar + Live Sensor Tiles */}
          <div className="mt-5 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-400">Overall Health Score</span>
                <span className={cn('font-semibold tabular-nums', statusStyles.text)}>
                  {machine.healthScore} / 100
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={cn('h-full rounded-full transition-all', statusStyles.bar)}
                  style={{ width: `${machine.healthScore}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-borderSubtle bg-canvas p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Thermometer className="h-3.5 w-3.5 text-rose-400" />
                  Process Temp
                </div>
                <p className="mt-1 text-base font-semibold text-slate-100 tabular-nums">
                  {machine.temperature.toFixed(1)}°C
                </p>
                <p className="text-[10px] text-slate-500 tabular-nums">
                  Air: {machine.airTemperature.toFixed(1)}°C
                </p>
              </div>

              <div className="rounded-lg border border-borderSubtle bg-canvas p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Gauge className="h-3.5 w-3.5 text-sky-400" />
                  Rotational Speed
                </div>
                <p className="mt-1 text-base font-semibold text-slate-100 tabular-nums">
                  {machine.rpm} rpm
                </p>
                <p className="text-[10px] text-slate-500">Spindle drive</p>
              </div>

              <div className="rounded-lg border border-borderSubtle bg-canvas p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Wrench className="h-3.5 w-3.5 text-amber-400" />
                  Torque
                </div>
                <p className="mt-1 text-base font-semibold text-slate-100 tabular-nums">
                  {machine.torque.toFixed(1)} Nm
                </p>
                <p className="text-[10px] text-slate-500">Axis load</p>
              </div>

              <div className="rounded-lg border border-borderSubtle bg-canvas p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Timer className="h-3.5 w-3.5 text-[#A3E635]" />
                  Tool Wear
                </div>
                <p className="mt-1 text-base font-semibold text-slate-100 tabular-nums">
                  {machine.toolWear} min
                </p>
                <p className="text-[10px] text-slate-500">Threshold: 220 min</p>
              </div>
            </div>
          </div>
        </div>

        {/* Failure Probability Gauge Card */}
        <div className="rounded-xl border border-borderSubtle bg-surface p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              AI Failure Probability Gauge
            </h3>
            <p className="text-xs text-slate-400">
              Real-time XGBoost inference score
            </p>
          </div>
          <FailureGauge probability={machine.failureProbability} />
          <div className="rounded-lg border border-borderSubtle bg-canvas px-3 py-2 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Last inference</span>
            <span className="font-mono text-slate-200">
              {formatTimestamp(machine.lastUpdated)}
            </span>
          </div>
        </div>
      </div>

      {/* 4 Telemetry History Charts + Failure Risk Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Temperature History */}
        <div className="rounded-xl border border-borderSubtle bg-surface p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-1">
            Temperature History
          </h3>
          <p className="text-[11px] text-slate-400 mb-3">
            Spindle temperature (°C) over {timeRange}
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 5, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Line type="monotone" dataKey="temperature" name="Temp (°C)" stroke="#FB7185" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Failure Risk Timeline */}
        <div className="rounded-xl border border-borderSubtle bg-surface p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-1">
            Failure-Risk Timeline
          </h3>
          <p className="text-[11px] text-slate-400 mb-3">
            Predicted failure probability (%) across risk bands
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 5, right: 10, left: -16, bottom: 0 }}>
                <ReferenceArea y1={0} y2={30} fill="#10B981" fillOpacity={0.05} />
                <ReferenceArea y1={31} y2={60} fill="#F59E0B" fillOpacity={0.07} />
                <ReferenceArea y1={61} y2={100} fill="#EF4444" fillOpacity={0.09} />
                <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="failureProbability"
                  name="Failure Prob (%)"
                  stroke="#F59E0B"
                  fill="#F59E0B"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* RPM History */}
        <div className="rounded-xl border border-borderSubtle bg-surface p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-1">
            RPM History
          </h3>
          <p className="text-[11px] text-slate-400 mb-3">
            Rotational speed (rpm)
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 5, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Line type="monotone" dataKey="rpm" name="RPM" stroke="#38BDF8" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Torque & Tool Wear */}
        <div className="rounded-xl border border-borderSubtle bg-surface p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-1">
            Torque & Tool Wear Progression
          </h3>
          <p className="text-[11px] text-slate-400 mb-3">
            Torque (Nm) and cumulative tool wear (min)
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 5, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.08)" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis yAxisId="right" orientation="right" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Line yAxisId="left" type="monotone" dataKey="torque" name="Torque (Nm)" stroke="#F59E0B" strokeWidth={2} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="toolWear" name="Tool Wear (min)" stroke="#A3E635" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Prediction History & Alert History */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="rounded-xl border border-borderSubtle bg-surface overflow-hidden">
          <div className="px-4 py-3.5 border-b border-borderSubtle">
            <h3 className="text-sm font-semibold text-slate-100">
              ML Prediction History
            </h3>
            <p className="text-[11px] text-slate-400">
              Recent inference runs & primary contributing features
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-borderSubtle bg-elevated/50 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Timestamp</th>
                  <th className="px-4 py-2.5 font-medium">Risk</th>
                  <th className="px-4 py-2.5 font-medium">Class</th>
                  <th className="px-4 py-2.5 font-medium">Top Factor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle">
                {machinePredictions.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {formatTimestamp(p.timestamp)}
                    </td>
                    <td
                      className={cn(
                        'px-4 py-2.5 font-semibold tabular-nums',
                        getProbabilityColor(p.failureProbability)
                      )}
                    >
                      {p.failureProbability}%
                    </td>
                    <td className="px-4 py-2.5 text-slate-200">
                      {p.predictedClass}
                      {p.failureMode !== 'None' && (
                        <span className="ml-1.5 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-400">
                          {p.failureMode}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {p.topContributingFactor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <AlertsPanel
          alerts={machineAlerts}
          onAcknowledge={onAcknowledgeAlert}
          limit={10}
        />
      </div>
    </div>
  );
}
