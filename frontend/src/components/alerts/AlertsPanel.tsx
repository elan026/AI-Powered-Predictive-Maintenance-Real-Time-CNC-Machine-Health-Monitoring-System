import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Clock,
  Info,
} from 'lucide-react';
import type { Alert } from '@/types';
import { cn, getSeverityStyle } from '@/lib/utils';

interface AlertsPanelProps {
  alerts: Alert[];
  onAcknowledge: (alertId: string) => void;
  onViewAll?: () => void;
  onSelectMachine?: (machineId: string) => void;
  limit?: number;
}

export function AlertsPanel({
  alerts,
  onAcknowledge,
  onViewAll,
  onSelectMachine,
  limit = 5,
}: AlertsPanelProps) {
  const visibleAlerts = alerts.slice(0, limit);
  const activeCount = alerts.filter((a) => a.status === 'Active').length;

  return (
    <div className="rounded-xl border border-borderSubtle bg-surface flex flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-borderSubtle">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-slate-100">Recent Alerts</h2>
          <span className="rounded-full bg-red-500/15 border border-red-500/25 px-2 py-0.5 text-[11px] font-semibold text-red-400 tabular-nums">
            {activeCount} active
          </span>
        </div>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors"
          >
            View all alerts
          </button>
        )}
      </div>

      {visibleAlerts.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-400">
          No alerts recorded in the current monitoring window.
        </div>
      ) : (
        <div className="divide-y divide-borderSubtle">
          {visibleAlerts.map((alert) => {
            const styles = getSeverityStyle(alert.severity);
            const SeverityIcon =
              alert.severity === 'CRITICAL'
                ? AlertOctagon
                : alert.severity === 'WARNING'
                ? AlertTriangle
                : Info;

            const isAcknowledged = alert.status === 'Acknowledged';

            return (
              <div
                key={alert.id}
                className={cn(
                  'flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 border-l-2 transition-colors hover:bg-white/[0.02]',
                  styles.borderLeft,
                  isAcknowledged && 'opacity-70'
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <SeverityIcon
                    className={cn('h-4 w-4 shrink-0 mt-0.5', styles.text)}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider',
                          styles.badge
                        )}
                      >
                        {alert.severity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectMachine?.(alert.machineId)}
                        className="font-mono text-xs font-semibold text-sky-400 hover:underline"
                      >
                        {alert.machineId}
                      </button>
                      <span className="text-xs font-medium text-slate-100">
                        {alert.description}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span>
                        {alert.metricLabel}:{' '}
                        <strong className="text-slate-200 tabular-nums">
                          {alert.metricValue}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Clock className="h-3 w-3" />
                        {alert.relativeTime}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end shrink-0">
                  {isAcknowledged ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
                      <Check className="h-3 w-3" />
                      Acknowledged
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAcknowledge(alert.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-borderSubtle bg-elevated px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-[#A3E635]/40 hover:bg-[#A3E635]/10 hover:text-[#A3E635] transition-colors"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
