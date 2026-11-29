import type { Machine } from '@/types';
import { MAINTENANCE_TIMELINE, PARTS_WEAR_ITEMS } from '@/data/mockData';
import { EquipmentCycle3D } from '@/components/machines/EquipmentCycle3D';
import { machinePulseApi } from '@/services/api';
import { cn, getOperationalBadgeStyle } from '@/lib/utils';

const PRODUCT_TYPE_MEDIA: Record<
  Machine['ai4iProductType'],
  { label: string; description: string }
> = {
  L: {
    label: 'Product Type: L · Standard Heavy Duty',
    description:
      'Heavy-duty vertical roughing machining center built for high-throughput steel billet turning and milling.',
  },
  M: {
    label: 'Product Type: M · Medium Precision',
    description:
      'Multi-axis precision vertical milling center engineered for aerospace and industrial aluminum housings.',
  },
  H: {
    label: 'Product Type: H · High Precision 5-Axis',
    description:
      'Ultra-high-precision 5-axis trunnion machining center for complex mirror-finish turbine and critical components.',
  },
};

interface EquipmentDetailsProps {
  machines: Machine[];
  selectedMachineId: string;
  onSelectMachine: (machineId: string) => void;
  onAction: (title: string, description: string, variant?: 'success' | 'warning' | 'error') => void;
}

export function EquipmentDetails({
  machines,
  selectedMachineId,
  onSelectMachine,
  onAction,
}: EquipmentDetailsProps) {
  const machine =
    machines.find((m) => m.id === selectedMachineId) ?? machines[0];
  const opStyle = getOperationalBadgeStyle(machine.operationalStatus);
  const typeMedia = PRODUCT_TYPE_MEDIA[machine.ai4iProductType];
  const sourceTag = machinePulseApi.isMockMode ? 'Demo data' : 'Live PostgreSQL';

  return (
    <div className="space-y-5">
      {/* Machine Switcher Strip */}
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
          Model: <strong className="font-mono text-slate-700">{machine.mlModelVersion}</strong>
        </span>
      </div>

      {/* Top Row: Equipment Profile + Operating Readings / Recent Status */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Equipment Profile */}
        <div className="xl:col-span-6 card-industrial p-5">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Equipment Profile
            </h2>
            <span className="text-xs font-medium text-[#0D7A78]">{sourceTag}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
            <div className="relative sm:col-span-6 rounded-xl overflow-hidden border border-borderSubtle bg-slate-900 aspect-[4/3]">
              <EquipmentCycle3D machine={machine} isPlaying />
              <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                5s Live Cycle
              </span>
            </div>

            <div className="sm:col-span-6 space-y-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {machine.name}
                </h3>
                <span className="mt-1.5 inline-flex items-center rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#0D7A78] dark:bg-teal-500/15 dark:border-teal-500/30 dark:text-teal-300">
                  {typeMedia.label}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {typeMedia.description}
              </p>

              <div className="pt-2 space-y-2 text-xs border-t border-borderSubtle">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Machine ID</span>
                  <span className="font-semibold text-[#0D7A78] font-mono">
                    {machine.id}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Location</span>
                  <span className="font-semibold text-[#0D7A78]">
                    {machine.location}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">In Service</span>
                  <span className="font-semibold text-[#0D7A78]">
                    {machine.inServiceDate}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Operating Readings + Recent Status */}
        <div className="xl:col-span-6 space-y-5">
          {/* Operating Readings */}
          <div className="card-industrial p-5">
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-sm font-bold text-slate-900">
                Operating Readings
              </h2>
              <span className="text-xs font-medium text-[#0D7A78]">
                Demo data
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-borderSubtle">
              <div className="pt-1 sm:pt-0">
                <p className="text-xs text-slate-500">Temperature (°C)</p>
                <p className="mt-1.5 text-2xl font-bold text-[#0D7A78] dark:text-teal-400 tabular-nums">
                  {machine.temperature.toFixed(1)}
                </p>
              </div>
              <div className="pt-2 sm:pt-0 sm:pl-4">
                <p className="text-xs text-slate-500">Spindle RPM</p>
                <p className="mt-1.5 text-2xl font-bold text-[#0D7A78] dark:text-teal-400 tabular-nums">
                  {machine.rpm.toLocaleString()}
                </p>
              </div>
              <div className="pt-2 sm:pt-0 sm:pl-4">
                <p className="text-xs text-slate-500">Torque (Nm)</p>
                <p className="mt-1.5 text-2xl font-bold text-[#0D7A78] dark:text-teal-400 tabular-nums">
                  {machine.torque.toFixed(1)}
                </p>
              </div>
              <div className="pt-2 sm:pt-0 sm:pl-4">
                <p className="text-xs text-slate-500">Tool Wear (%)</p>
                <p className="mt-1.5 text-2xl font-bold text-[#0D7A78] dark:text-teal-400 tabular-nums">
                  {machine.toolWearPct}
                </p>
              </div>
            </div>
          </div>

          {/* Recent Status */}
          <div className="card-industrial p-5">
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-sm font-bold text-slate-900">
                Recent Status
              </h2>
              <span className="text-xs font-medium text-[#0D7A78]">
                Demo data
              </span>
            </div>

            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 flex flex-wrap items-center justify-between gap-4 dark:bg-teal-500/10 dark:border-teal-500/25">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    'mt-1 h-3.5 w-3.5 rounded-full shrink-0',
                    opStyle.dot
                  )}
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {machine.operationalStatus === 'HOLD'
                      ? 'Immediate inspection required'
                      : machine.operationalStatus === 'INSPECT'
                      ? 'Elevated wear or thermal drift'
                      : 'Machine condition is stable'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {machine.operationalStatus === 'PASS'
                      ? 'All key parameters are within normal operating range.'
                      : `Health Score: ${machine.healthScore}/100 · Failure Risk: ${machine.failureProbability}%`}
                  </p>
                </div>
              </div>

              <span
                className={cn(
                  'rounded-lg border px-4 py-1.5 text-xs font-bold tracking-wider',
                  opStyle.pill
                )}
              >
                {machine.operationalStatus}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Maintenance Timeline, Parts and Tools Wear, Operator Action */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Maintenance Timeline */}
        <div className="lg:col-span-5 card-industrial p-5">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Maintenance Timeline
            </h2>
            <span className="text-xs font-medium text-[#0D7A78]">Demo data</span>
          </div>

          <div className="divide-y divide-borderSubtle">
            {MAINTENANCE_TIMELINE.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-3 text-xs"
              >
                <span className="font-medium text-slate-800">{item.task}</span>
                <div className="flex items-center gap-6">
                  <span className="font-medium text-[#0D7A78]">
                    {item.dateLabel}
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Parts and Tools Wear */}
        <div className="lg:col-span-5 card-industrial p-5">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Parts and Tools Wear
            </h2>
            <span className="text-xs font-medium text-[#0D7A78]">Demo data</span>
          </div>

          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 border-b border-borderSubtle">
                <th className="pb-2 font-semibold">Part / Tool</th>
                <th className="pb-2 font-semibold">Wear Level</th>
                <th className="pb-2 text-right font-semibold">Last Replaced</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle">
              {PARTS_WEAR_ITEMS.map((item, idx) => {
                const wearVal =
                  idx === 0 ? machine.toolWearPct : item.wearLevel;
                return (
                  <tr key={item.id}>
                    <td className="py-3 font-medium text-slate-800">
                      {item.part}
                    </td>
                    <td
                      className={cn(
                        'py-3 font-bold tabular-nums',
                        wearVal >= 45
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-[#0D7A78] dark:text-teal-400'
                      )}
                    >
                      {wearVal}%
                    </td>
                    <td className="py-3 text-right font-medium text-[#0D7A78]">
                      {item.lastReplaced}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Operator Action */}
        <div className="lg:col-span-2 card-industrial p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Operator Action
            </h2>
            <p className="text-xs font-medium text-[#0D7A78] mt-0.5">
              Demo data
            </p>
          </div>

          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/75 p-4 flex flex-col justify-between flex-1 dark:bg-amber-500/10 dark:border-amber-500/25">
            <p className="text-xs font-medium text-amber-800 dark:text-amber-300 leading-relaxed">
              If any issue is detected, immediately pause the machine.
            </p>

            <button
              type="button"
              onClick={() =>
                onAction(
                  'Supervisor escalation sent',
                  `Paused ${machine.name} and alerted shift supervisor.`,
                  'warning'
                )
              }
              className="mt-4 w-full rounded-lg border border-amber-400 bg-surface px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-500 hover:text-white transition-colors dark:text-amber-300"
            >
              Pause and call supervisor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
