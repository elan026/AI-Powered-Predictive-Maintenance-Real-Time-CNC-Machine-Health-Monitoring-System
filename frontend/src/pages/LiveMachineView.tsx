import { useState } from 'react';
import { Eye, Layers } from 'lucide-react';
import type { Machine } from '@/types';
import { cn, getOperationalBadgeStyle } from '@/lib/utils';

interface LiveMachineViewProps {
  machines: Machine[];
  selectedMachineId: string;
  onSelectMachine: (machineId: string) => void;
  onAction: (title: string, description: string, variant?: 'success' | 'info' | 'warning') => void;
}

export function LiveMachineView({
  machines,
  selectedMachineId,
  onSelectMachine,
  onAction,
}: LiveMachineViewProps) {
  const [viewAngle, setViewAngle] = useState<'Front' | 'Left' | 'Top'>('Front');
  const [layer, setLayer] = useState<'External' | 'Internal'>('External');

  const machine =
    machines.find((m) => m.id === selectedMachineId) ?? machines[0];
  const opStyle = getOperationalBadgeStyle(machine.operationalStatus);

  return (
    <div className="space-y-4">
      {/* Main Machine Visualization Card */}
      <div className="card-industrial p-5">
        {/* Top Header + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {machine.name}
              </h2>
              <p className="text-xs font-medium text-[#0D7A78]">
                Demo data · {machine.location}
              </p>
            </div>

            <select
              value={machine.id}
              onChange={(e) => onSelectMachine(e.target.value)}
              aria-label="Select CNC machine"
              className="rounded-lg border border-borderSubtle bg-elevated px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#0D7A78] focus:outline-none"
            >
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.operationalStatus})
                </option>
              ))}
            </select>
          </div>

          {/* View Angle & Layers */}
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <p className="text-[11px] font-medium text-slate-500 mb-1 flex items-center gap-1">
                <Eye className="h-3 w-3" /> View angle
              </p>
              <div className="inline-flex rounded-lg border border-borderSubtle bg-surface p-0.5">
                {(['Front', 'Left', 'Top'] as const).map((angle) => (
                  <button
                    key={angle}
                    type="button"
                    onClick={() => setViewAngle(angle)}
                    className={cn(
                      'rounded-md px-3 py-1 text-xs font-medium transition-colors',
                      viewAngle === angle
                        ? 'bg-[#0D7A78] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {angle}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-500 mb-1 flex items-center gap-1">
                <Layers className="h-3 w-3" /> Layers
              </p>
              <div className="inline-flex rounded-lg border border-borderSubtle bg-surface p-0.5">
                {(['External', 'Internal'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLayer(l)}
                    className={cn(
                      'rounded-md px-3 py-1 text-xs font-medium transition-colors',
                      layer === l
                        ? 'bg-[#0D7A78] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Center Visual + Right Live Readings */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* Interactive CNC Visual */}
          <div className="xl:col-span-8 relative rounded-xl border border-borderSubtle bg-slate-100 overflow-hidden min-h-[340px] flex flex-col justify-between">
            <img
              src="/images/cnc-conveyor.jpg"
              alt={`${machine.name} live machine view`}
              className={cn(
                'absolute inset-0 h-full w-full object-cover transition-all duration-300',
                viewAngle === 'Left' && 'scale-105 -translate-x-2',
                viewAngle === 'Top' && 'scale-110 -translate-y-2',
                layer === 'Internal' && 'brightness-75 contrast-125 saturate-50'
              )}
            />

            {/* Internal Schematic X-Ray Overlay */}
            {layer === 'Internal' && (
              <div className="absolute inset-0 bg-[#061822]/45 pointer-events-none flex items-center justify-center">
                <div className="rounded-xl border border-teal-400/50 bg-[#061822]/80 px-4 py-3 text-xs text-teal-200 backdrop-blur-xs space-y-1.5 shadow-xl">
                  <p className="font-semibold text-teal-300 uppercase tracking-wider text-[10px]">
                    Internal Telemetry Overlay · {viewAngle} Axis
                  </p>
                  <p className="tabular-nums">
                    Spindle Core: <strong>{machine.temperature.toFixed(1)}°C</strong> · Vibration:{' '}
                    <strong>{machine.vibration} mm/s</strong>
                  </p>
                  <p className="tabular-nums">
                    Bearing Load: <strong>{machine.torque.toFixed(1)} Nm</strong> · Tool Wear:{' '}
                    <strong>{machine.toolWearPct}%</strong>
                  </p>
                </div>
              </div>
            )}

            {/* Top-left Status Legend */}
            <div className="relative z-10 p-4 flex items-start justify-between">
              <div className="rounded-lg border border-borderSubtle bg-surface/95 backdrop-blur-xs px-3.5 py-2.5 shadow-sm space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500">Status</p>
                {(['PASS', 'INSPECT', 'HOLD'] as const).map((st) => {
                  const active = machine.operationalStatus === st;
                  const dotColor =
                    st === 'PASS'
                      ? 'bg-emerald-600'
                      : st === 'INSPECT'
                      ? 'bg-amber-500'
                      : 'bg-red-600';
                  return (
                    <div
                      key={st}
                      className={cn(
                        'flex items-center gap-2 text-xs',
                        active
                          ? 'font-bold text-slate-900'
                          : 'font-medium text-slate-500 opacity-75'
                      )}
                    >
                      <span
                        className={cn(
                          'h-2.5 w-2.5 rounded-full',
                          dotColor,
                          active && 'ring-2 ring-offset-1 ring-slate-400'
                        )}
                      />
                      <span>{st}</span>
                    </div>
                  );
                })}
              </div>

              <span
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-bold shadow-xs',
                  opStyle.pill
                )}
              >
                {viewAngle} View · {layer}
              </span>
            </div>

            {/* Bottom Conveyor Flow Bar */}
            <div className="relative z-10 bg-gradient-to-t from-black/75 via-black/40 to-transparent px-6 pb-3 pt-8">
              <div className="grid grid-cols-3 text-center text-xs font-bold tracking-wider">
                <span
                  className={cn(
                    'py-1 rounded',
                    machine.operationalStatus === 'PASS'
                      ? 'text-emerald-300 bg-emerald-500/25 border border-emerald-400/50'
                      : 'text-emerald-200/70'
                  )}
                >
                  PASS
                </span>
                <span
                  className={cn(
                    'py-1 rounded',
                    machine.operationalStatus === 'INSPECT'
                      ? 'text-amber-300 bg-amber-500/25 border border-amber-400/50'
                      : 'text-amber-200/70'
                  )}
                >
                  INSPECT
                </span>
                <span
                  className={cn(
                    'py-1 rounded',
                    machine.operationalStatus === 'HOLD'
                      ? 'text-red-300 bg-red-500/25 border border-red-400/50'
                      : 'text-red-200/70'
                  )}
                >
                  HOLD
                </span>
              </div>
            </div>
          </div>

          {/* Right: Live Readings Panel */}
          <div className="xl:col-span-4 rounded-xl border border-borderSubtle bg-surface p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Live readings{' '}
                <span className="font-normal text-slate-500">(Demo data)</span>
              </h3>

              <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
                <div>
                  <p className="text-xs text-slate-500">Spindle RPM</p>
                  <p className="mt-1 text-2xl font-bold text-[#0D7A78] dark:text-teal-400 tabular-nums">
                    {machine.rpm.toLocaleString()}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Torque (Nm)</p>
                  <p className="mt-1 text-2xl font-bold text-[#0D7A78] dark:text-teal-400 tabular-nums">
                    {machine.torque.toFixed(1)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Temperature (°C)</p>
                  <p
                    className={cn(
                      'mt-1 text-2xl font-bold tabular-nums',
                      machine.temperature >= 79
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-[#0D7A78] dark:text-teal-400'
                    )}
                  >
                    {machine.temperature.toFixed(1)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Tool Wear (%)</p>
                  <p
                    className={cn(
                      'mt-1 text-2xl font-bold tabular-nums',
                      machine.toolWearPct >= 75
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-[#0D7A78] dark:text-teal-400'
                    )}
                  >
                    {machine.toolWearPct}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Feed Rate (%)</p>
                  <p className="mt-1 text-2xl font-bold text-[#0D7A78] dark:text-teal-400 tabular-nums">
                    {machine.feedRate}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Vibration (mm/s)</p>
                  <p
                    className={cn(
                      'mt-1 text-2xl font-bold tabular-nums',
                      machine.vibration >= 2.5
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-[#0D7A78] dark:text-teal-400'
                    )}
                  >
                    {machine.vibration.toFixed(2)}
                  </p>
                </div>

                <div className="col-span-2 pt-2 border-t border-borderSubtle">
                  <p className="text-xs text-slate-500">Cycle Time (s)</p>
                  <p className="mt-1 text-2xl font-bold text-[#0D7A78] dark:text-teal-400 tabular-nums">
                    {machine.cycleTime.toFixed(1)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Operator Actions + System Status */}
      <div className="card-industrial p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-9 space-y-3">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-bold text-slate-900">
                Operator actions
              </h3>
              <span className="text-xs font-medium text-[#0D7A78]">Demo data</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-teal-200 bg-teal-50/70 p-4 dark:bg-teal-500/10 dark:border-teal-500/25">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Monitor machine
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Keep the machine running within normal operating range.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAction(
                      'Monitoring confirmed',
                      `${machine.name} remains in active production watch.`,
                      'success'
                    )
                  }
                  className="shrink-0 rounded-md border border-[#0D7A78] bg-surface px-4 py-1.5 text-xs font-semibold text-[#0D7A78] hover:bg-[#0D7A78] hover:text-white transition-colors"
                >
                  Monitor
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50/70 p-4 dark:bg-amber-500/10 dark:border-amber-500/25">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Inspect tool
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Check the current tool condition and replace if needed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAction(
                      'Tool inspection queued',
                      `Scheduled cutting edge check for ${machine.name}.`,
                      'warning'
                    )
                  }
                  className="shrink-0 rounded-md border border-amber-500 bg-surface px-4 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-500 hover:text-white transition-colors dark:text-amber-300"
                >
                  Inspect
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-borderSubtle pt-4 lg:pt-0 lg:pl-5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">System status</span>
              <span className="text-[#0D7A78] font-medium">Demo data</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-700 font-medium">Power</span>
              <span className="font-semibold text-[#0D7A78] dark:text-teal-400">
                {machine.powerStatus}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-700 font-medium">Coolant</span>
              <span
                className={cn(
                  'font-semibold',
                  machine.coolantStatus === 'Normal'
                    ? 'text-[#0D7A78] dark:text-teal-400'
                    : 'text-amber-600 dark:text-amber-400'
                )}
              >
                {machine.coolantStatus}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-700 font-medium">Air Pressure</span>
              <span className="font-semibold text-[#0D7A78] dark:text-teal-400">
                {machine.airPressureStatus}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
