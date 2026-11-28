import type { Machine } from '@/types';
import { INITIAL_BATCHES, QUALITY_CHECKPOINTS } from '@/data/mockData';
import { cn } from '@/lib/utils';

interface ProductionQualityProps {
  machines: Machine[];
  onAction: (title: string, description: string, variant?: 'success' | 'warning' | 'error') => void;
}

export function ProductionQuality({
  machines,
  onAction,
}: ProductionQualityProps) {
  const holdCount = machines.filter((m) => m.operationalStatus === 'HOLD').length;
  const inspectCount = machines.filter(
    (m) => m.operationalStatus === 'INSPECT'
  ).length;

  const priorityLevel: 'Normal' | 'Elevated' | 'Critical' =
    holdCount > 1 ? 'Critical' : inspectCount > 2 ? 'Elevated' : 'Normal';

  return (
    <div className="space-y-5">
      {/* Top Row: Quality Outlook & Inspection Priority */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Quality Outlook */}
        <div className="card-industrial p-5">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-bold text-slate-900">Quality outlook</h2>
            <span className="text-xs font-medium text-[#0D7A78]">Demo data</span>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 dark:bg-emerald-500/10 dark:border-emerald-500/25">
            <div className="flex items-center gap-4">
              <span className="h-11 w-11 rounded-full bg-emerald-600 shrink-0" />
              <div>
                <h3 className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                  Quality risk low
                </h3>
                <p className="text-sm font-semibold text-slate-800">
                  Continue standard inspection
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-600 leading-relaxed">
              Current quality posture is within normal range. Maintain routine
              inspection and monitoring across active CNC lines.
            </p>
          </div>
        </div>

        {/* Inspection Priority */}
        <div className="card-industrial p-5">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Inspection priority
            </h2>
            <span className="text-xs font-medium text-[#0D7A78]">Demo data</span>
          </div>

          <div className="rounded-xl border border-borderSubtle bg-surface p-4 flex items-center gap-5">
            {/* Traffic Light Stack */}
            <div className="flex flex-col gap-1.5 shrink-0">
              <div
                className={cn(
                  'h-7 w-12 rounded-md transition-opacity',
                  priorityLevel === 'Normal'
                    ? 'bg-emerald-600 opacity-100'
                    : 'bg-emerald-600/35'
                )}
              />
              <div
                className={cn(
                  'h-7 w-12 rounded-md transition-opacity',
                  priorityLevel === 'Elevated'
                    ? 'bg-amber-400 opacity-100'
                    : 'bg-amber-400/75'
                )}
              />
              <div
                className={cn(
                  'h-7 w-12 rounded-md transition-opacity',
                  priorityLevel === 'Critical'
                    ? 'bg-red-600 opacity-100'
                    : 'bg-red-600/75'
                )}
              />
            </div>

            <div>
              <h3 className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {priorityLevel}
              </h3>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                No immediate action required
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Continue standard inspection workflow.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Batch Traceability & Quality Checkpoints + Operator Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Batch Traceability */}
        <div className="card-industrial p-5">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Batch traceability
            </h2>
            <span className="text-xs font-medium text-[#0D7A78]">Demo data</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-separate border-spacing-y-2">
              <thead>
                <tr className="text-left text-slate-700">
                  <th className="pb-1 font-bold">
                    Batch ID{' '}
                    <span className="font-medium text-[#0D7A78]">Demo data</span>
                  </th>
                  <th className="pb-1 text-center font-bold" colSpan={3}>
                    Inspection checkpoints
                  </th>
                </tr>
                <tr className="text-[11px] font-bold text-slate-600">
                  <th />
                  <th className="text-center pb-1">PASS</th>
                  <th className="text-center pb-1">INSPECT</th>
                  <th className="text-center pb-1">HOLD</th>
                </tr>
              </thead>
              <tbody>
                {INITIAL_BATCHES.map((row) => (
                  <tr key={row.batchId}>
                    <td className="py-2 pr-3 font-bold text-slate-900 whitespace-nowrap">
                      {row.batchId}
                    </td>
                    <td className="px-1">
                      <div
                        className={cn(
                          'rounded-md py-2 text-center font-bold',
                          row.pass === 'PASS'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                            : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                        )}
                      >
                        {row.pass}
                      </div>
                    </td>
                    <td className="px-1">
                      <div
                        className={cn(
                          'rounded-md py-2 text-center font-bold',
                          row.inspect === 'PASS'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                            : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                        )}
                      >
                        {row.inspect}
                      </div>
                    </td>
                    <td className="px-1">
                      {row.hold ? (
                        <div className="rounded-md bg-red-50 py-2 text-center font-bold text-red-600 dark:bg-red-500/15 dark:text-red-400">
                          {row.hold}
                        </div>
                      ) : (
                        <div className="rounded-md bg-slate-50 py-2 text-center text-slate-400">
                          —
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quality Checkpoints + Operator Actions */}
        <div className="card-industrial p-5 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-sm font-bold text-slate-900">
                Quality checkpoints
              </h2>
              <span className="text-xs font-medium text-[#0D7A78]">
                Demo data
              </span>
            </div>

            <div className="divide-y divide-borderSubtle">
              {QUALITY_CHECKPOINTS.map((cp) => (
                <div
                  key={cp.id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        'h-3 w-3 rounded-full shrink-0',
                        cp.status === 'pass' ? 'bg-emerald-600' : 'bg-amber-500'
                      )}
                    />
                    <span
                      className={cn(
                        'text-slate-900',
                        cp.status === 'warn' ? 'font-bold' : 'font-medium'
                      )}
                    >
                      {cp.label}
                    </span>
                  </div>
                  <span className="text-slate-600">{cp.detail}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Operator Actions */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Operator actions
              </h3>
              <span className="text-xs font-medium text-[#0D7A78]">
                Demo data
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  onAction(
                    'Tool inspection started',
                    'Logged operator tool-condition verification request.',
                    'warning'
                  )
                }
                className="text-left rounded-lg border border-amber-200 bg-amber-50/75 p-4 hover:border-amber-400 transition-colors dark:bg-amber-500/10 dark:border-amber-500/25"
              >
                <p className="text-xs font-bold text-slate-900">Inspect tool</p>
                <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                  Check the current tool condition and replace if needed.
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAction(
                    'Supervisor notified',
                    'Production pause escalation sent to floor supervisor.',
                    'error'
                  )
                }
                className="text-left rounded-lg border border-red-200 bg-red-50/75 p-4 hover:border-red-400 transition-colors dark:bg-red-500/10 dark:border-red-500/25"
              >
                <p className="text-xs font-bold text-red-700 dark:text-red-400">
                  Pause and call supervisor
                </p>
                <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                  Pause production and escalate if an issue is suspected.
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
