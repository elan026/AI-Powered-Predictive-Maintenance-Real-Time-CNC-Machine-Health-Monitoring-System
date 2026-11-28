import { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Machine, SensorReading } from '@/types';
import { cn } from '@/lib/utils';

interface LiveTelemetryProps {
  machines: Machine[];
  readings: SensorReading[];
  selectedMachineId: string;
  onSelectMachine: (machineId: string) => void;
}

export function LiveTelemetry({
  machines,
  readings,
  selectedMachineId,
  onSelectMachine,
}: LiveTelemetryProps) {
  const machine =
    machines.find((m) => m.id === selectedMachineId) ?? machines[0];

  const chartSeries = useMemo(() => {
    const machineReadings = readings
      .filter((r) => r.machineId === machine.id)
      .slice(-24);

    return machineReadings.map((r) => {
      const d = new Date(r.timestamp);
      return {
        label: d.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
        airTemp: r.airTemperature,
        processTemp: r.temperature,
        rpm: r.rpm,
        torque: r.torque,
        toolWear: r.toolWear,
      };
    });
  }, [readings, machine.id]);

  const metricCards = [
    {
      label: 'Air Temp',
      unit: '°C',
      value: machine.airTemperature.toFixed(1),
      status: 'Machine operating within range',
      warn: false,
    },
    {
      label: 'Process Temp',
      unit: '°C',
      value: machine.temperature.toFixed(1),
      status:
        machine.temperature >= 78
          ? 'Temperature elevated'
          : 'Machine operating within range',
      warn: machine.temperature >= 78,
    },
    {
      label: 'RPM',
      unit: 'rpm',
      value: machine.rpm.toLocaleString(),
      status: 'Machine operating within range',
      warn: false,
    },
    {
      label: 'Torque',
      unit: 'Nm',
      value: machine.torque.toFixed(1),
      status:
        machine.torque >= 48
          ? 'High axis torque load'
          : 'Machine operating within range',
      warn: machine.torque >= 48,
    },
    {
      label: 'Tool Wear',
      unit: 'min',
      value: String(machine.toolWear),
      status: 'Tool wear increasing',
      warn: true,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Unit Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {machines.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMachine(m.id)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                m.id === machine.id
                  ? 'border-[#0D7A78] bg-[#0D7A78] text-white'
                  : 'border-borderSubtle bg-surface text-slate-600 hover:text-slate-900'
              )}
            >
              {m.name}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          Streaming {chartSeries.length} latest hourly samples
        </span>
      </div>

      {/* 5 Top Sensor KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {metricCards.map((card) => (
          <div key={card.label} className="card-industrial p-4">
            <p className="text-sm font-bold text-slate-900">{card.label}</p>
            <p className="text-xs text-slate-500 mt-0.5">{card.unit}</p>
            <p
              className={cn(
                'mt-2 text-3xl font-bold tabular-nums tracking-tight',
                card.warn
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-[#0D7A78] dark:text-teal-400'
              )}
            >
              {card.value}
            </p>
            <div className="mt-3 flex items-start gap-2 text-xs text-slate-600">
              <span
                className={cn(
                  'mt-1 h-2.5 w-2.5 rounded-full shrink-0',
                  card.warn ? 'bg-amber-500' : 'bg-emerald-600'
                )}
              />
              <span className="leading-snug">{card.status}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Telemetry Over Time Chart */}
      <div className="card-industrial p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              Telemetry Over Time
            </h2>
            <span className="text-xs font-medium text-[#0D7A78]">
              (Demo data)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-[#0D7A78]" />
              Air Temp °C
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-[#38BDF8]" />
              Process Temp °C
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-[#115E59]" />
              RPM
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-[#D97706]" />
              Torque Nm
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-[#DC2626]" />
              Tool Wear min
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-center">
          <div className="xl:col-span-10 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartSeries}
                margin={{ top: 10, right: 16, left: -8, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="rgba(148, 163, 184, 0.14)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#0D7A78"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 'auto']}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#0F766E"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 4000]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="processTemp"
                  name="Process Temp (°C)"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="rpm"
                  name="RPM"
                  stroke="#115E59"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="airTemp"
                  name="Air Temp (°C)"
                  stroke="#0D7A78"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="torque"
                  name="Torque (Nm)"
                  stroke="#D97706"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="toolWear"
                  name="Tool Wear (min)"
                  stroke="#DC2626"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Right Live Value Callout Pills */}
          <div className="xl:col-span-2 flex xl:flex-col flex-wrap gap-2">
            <div className="rounded-lg border border-sky-200 bg-surface px-3 py-1.5 text-xs font-bold text-sky-600 tabular-nums shadow-xs">
              {machine.temperature.toFixed(1)} °C
            </div>
            <div className="rounded-lg border border-slate-300 bg-surface px-3 py-1.5 text-xs font-bold text-slate-900 tabular-nums shadow-xs">
              {machine.rpm.toLocaleString()} rpm
            </div>
            <div className="rounded-lg border border-teal-200 bg-surface px-3 py-1.5 text-xs font-bold text-[#0D7A78] tabular-nums shadow-xs">
              {machine.airTemperature.toFixed(1)} °C
            </div>
            <div className="rounded-lg border border-amber-200 bg-surface px-3 py-1.5 text-xs font-bold text-amber-600 tabular-nums shadow-xs">
              {machine.torque.toFixed(1)} Nm
            </div>
            <div className="rounded-lg border border-red-200 bg-surface px-3 py-1.5 text-xs font-bold text-red-600 tabular-nums shadow-xs">
              {machine.toolWear} min
            </div>
          </div>
        </div>

        <p className="mt-3 text-center text-xs text-slate-600">
          Time <span className="text-[#0D7A78] font-medium">(Demo data)</span>
        </p>
      </div>
    </div>
  );
}
