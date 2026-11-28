import { Gauge, Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import type { SimulationSpeed } from '@/types';
import { cn, formatFullDateTime } from '@/lib/utils';
import { HoverTooltip } from '@/components/ui/HoverTooltip';

interface SimulationControlBarProps {
  isRunning: boolean;
  speed: SimulationSpeed;
  tickCount: number;
  simDateIso: string;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onStep: () => void;
  onSpeedChange: (speed: SimulationSpeed) => void;
}

const SPEED_OPTIONS: Array<{
  value: SimulationSpeed;
  label: string;
  desc: string;
  tooltip: string;
}> = [
  {
    value: 'realtime',
    label: 'Real-time',
    desc: '1h / hr',
    tooltip: 'Advances the simulation by 1 hour every 1 real-time hour.',
  },
  {
    value: 'demo',
    label: 'Demo',
    desc: '1h / 30s',
    tooltip: 'Advances the simulation by 1 hour every 30 seconds.',
  },
  {
    value: 'fast',
    label: 'Fast',
    desc: '1h / 5s',
    tooltip: 'Advances the simulation by 1 hour every 5 seconds.',
  },
];

export function SimulationControlBar({
  isRunning,
  speed,
  tickCount,
  simDateIso,
  onStart,
  onPause,
  onReset,
  onStep,
  onSpeedChange,
}: SimulationControlBarProps) {
  return (
    <div className="border-b border-borderSubtle bg-elevated px-4 py-2 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 pr-3 border-r border-borderSubtle">
            <Gauge className="h-4 w-4 text-[#0D7A78]" />
            <span className="text-xs font-semibold text-slate-700">
              AI4I Simulator
            </span>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                isRunning
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isRunning ? 'bg-emerald-600 animate-pulse' : 'bg-slate-500'
                )}
              />
              {isRunning ? 'Running' : 'Paused'}
            </span>
            <span className="hidden md:inline text-[11px] text-slate-500 tabular-nums">
              {formatFullDateTime(simDateIso)}
            </span>
            {tickCount > 0 && (
              <HoverTooltip
                title="Extra Hours Simulated"
                description={`Simulation is ${tickCount} hour${tickCount === 1 ? '' : 's'} ahead of baseline.`}
                align="left"
              >
                <span className="text-[11px] font-medium text-[#0D7A78] tabular-nums cursor-help border-b border-dotted border-[#0D7A78]/50">
                  +{tickCount}h
                </span>
              </HoverTooltip>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {isRunning ? (
              <HoverTooltip
                title="Pause Simulation"
                description="Holds automatic hourly updates so you can inspect current sensor readings."
                align="left"
              >
                <button
                  type="button"
                  onClick={onPause}
                  className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 transition-colors dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-300"
                >
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </button>
              </HoverTooltip>
            ) : (
              <HoverTooltip
                title="Start Simulation"
                description="Resumes automatic hourly sensor ticks at the selected speed."
                align="left"
              >
                <button
                  type="button"
                  onClick={onStart}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#0D7A78]/30 bg-[#0D7A78] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#0B6664] transition-colors"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start
                </button>
              </HoverTooltip>
            )}

            <HoverTooltip
              title="Advance +1 Extra Hour"
              description="Moves the simulation clock forward by 1 hour, updates temperature, RPM, torque, tool wear, and ML risk scores, and checks alert thresholds."
              align="left"
            >
              <button
                type="button"
                onClick={onStep}
                className="inline-flex items-center gap-1.5 rounded-md border border-borderSubtle bg-surface px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#0D7A78]/50 hover:text-[#0D7A78] transition-colors"
              >
                <StepForward className="h-3.5 w-3.5 text-[#0D7A78]" />
                <span>+1h Step</span>
              </button>
            </HoverTooltip>

            <HoverTooltip
              title="Reset Baseline"
              description="Restores all 6 CNC machines, sensor logs, and alerts back to baseline."
              align="left"
            >
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-md border border-borderSubtle bg-surface px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                Reset
              </button>
            </HoverTooltip>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-slate-500 hidden sm:inline">
            Speed:
          </span>
          <div className="inline-flex items-center rounded-md border border-borderSubtle bg-surface p-0.5">
            {SPEED_OPTIONS.map((opt) => {
              const active = speed === opt.value;
              return (
                <HoverTooltip
                  key={opt.value}
                  title={`${opt.label} (${opt.desc})`}
                  description={opt.tooltip}
                  align="right"
                >
                  <button
                    type="button"
                    onClick={() => onSpeedChange(opt.value)}
                    className={cn(
                      'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                      active
                        ? 'bg-[#0D7A78] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {opt.label}{' '}
                    <span className="hidden md:inline text-[10px] opacity-80">
                      ({opt.desc})
                    </span>
                  </button>
                </HoverTooltip>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
