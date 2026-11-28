import {
  Activity,
  ArrowUpRight,
  Gauge,
  Thermometer,
  Timer,
  Wrench,
} from 'lucide-react';
import type { Machine } from '@/types';
import { cn, getProbabilityColor, getStatusColor } from '@/lib/utils';

interface MachineCardProps {
  machine: Machine;
  onViewDetails: (machineId: string) => void;
}

export function MachineCard({ machine, onViewDetails }: MachineCardProps) {
  const statusStyles = getStatusColor(machine.status);

  return (
    <div className="group flex flex-col justify-between rounded-xl border border-borderSubtle bg-surface p-4 transition-colors hover:border-white/15">
      <div>
        {/* Card Top Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-sky-400 tracking-wide">
                {machine.id}
              </span>
              <span className="text-[11px] text-slate-500">· {machine.location}</span>
            </div>
            <h3 className="mt-1 text-sm font-semibold text-slate-100 truncate">
              {machine.name}
            </h3>
            <p className="text-[11px] text-slate-400 truncate">{machine.modelType}</p>
          </div>

          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium shrink-0',
              statusStyles.badge
            )}
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', statusStyles.dot)} />
            {machine.status}
          </span>
        </div>

        {/* Health Score Progress */}
        <div className="mt-4 rounded-lg border border-borderSubtle bg-canvas/70 p-3">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400 font-medium">Health Score</span>
            <span className={cn('font-semibold tabular-nums', statusStyles.text)}>
              {machine.healthScore} / 100
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                statusStyles.bar
              )}
              style={{ width: `${machine.healthScore}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1">
              <Activity className="h-3.5 w-3.5 text-slate-500" />
              Failure Probability
            </span>
            <span
              className={cn(
                'font-semibold tabular-nums',
                getProbabilityColor(machine.failureProbability)
              )}
            >
              {machine.failureProbability}%
            </span>
          </div>
        </div>

        {/* Sensor Telemetry Grid */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-borderSubtle bg-elevated/40 px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Thermometer className="h-3.5 w-3.5 text-rose-400" />
              <span>Temperature</span>
            </div>
            <p
              className={cn(
                'mt-1 text-sm font-semibold tabular-nums',
                machine.temperature >= 80 ? 'text-amber-400' : 'text-slate-100'
              )}
            >
              {machine.temperature.toFixed(1)}°C
            </p>
          </div>

          <div className="rounded-lg border border-borderSubtle bg-elevated/40 px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Gauge className="h-3.5 w-3.5 text-sky-400" />
              <span>RPM</span>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-100 tabular-nums">
              {machine.rpm}
            </p>
          </div>

          <div className="rounded-lg border border-borderSubtle bg-elevated/40 px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Wrench className="h-3.5 w-3.5 text-amber-400" />
              <span>Torque</span>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-100 tabular-nums">
              {machine.torque.toFixed(1)} Nm
            </p>
          </div>

          <div className="rounded-lg border border-borderSubtle bg-elevated/40 px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Timer className="h-3.5 w-3.5 text-[#A3E635]" />
              <span>Tool Wear</span>
            </div>
            <p
              className={cn(
                'mt-1 text-sm font-semibold tabular-nums',
                machine.toolWear >= 210 ? 'text-amber-400' : 'text-slate-100'
              )}
            >
              {machine.toolWear} min
            </p>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <button
        type="button"
        onClick={() => onViewDetails(machine.id)}
        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg border border-borderSubtle bg-elevated px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#A3E635]/40 hover:bg-[#A3E635]/10 hover:text-[#A3E635] transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A3E635]"
      >
        <span>View Details</span>
        <ArrowUpRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
