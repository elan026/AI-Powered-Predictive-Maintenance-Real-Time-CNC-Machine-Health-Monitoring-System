import { useState } from 'react';
import { X } from 'lucide-react';
import type { Alert, AlertSeverity } from '@/types';
import { cn, formatFullDateTime, getSeverityStyle } from '@/lib/utils';

interface AlertsProps {
  alerts: Alert[];
  onAcknowledge: (alertId: string) => void;
  onMarkInspected: (alertId: string) => void;
  onNotifySupervisor: (alert: Alert) => void;
  onSelectMachine: (machineId: string) => void;
}

export function Alerts({
  alerts,
  onAcknowledge,
  onMarkInspected,
  onNotifySupervisor,
  onSelectMachine,
}: AlertsProps) {
  const [filter, setFilter] = useState<'ALL' | AlertSeverity>('ALL');
  const [selectedAlertId, setSelectedAlertId] = useState<string>(
    alerts[0]?.id ?? ''
  );

  const filtered = alerts.filter((a) =>
    filter === 'ALL' ? true : a.severity === filter
  );

  const selectedAlert =
    alerts.find((a) => a.id === selectedAlertId) ?? filtered[0] ?? null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left: Alerts Table */}
      <div className="xl:col-span-8 card-industrial p-5">
        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {(
            [
              { key: 'ALL', label: 'All' },
              { key: 'CRITICAL', label: 'Critical' },
              { key: 'WARNING', label: 'Warnings' },
              { key: 'INFO', label: 'Info' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                'rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors',
                filter === tab.key
                  ? 'border-[#0D7A78] bg-[#0D7A78] text-white'
                  : 'border-borderSubtle bg-surface text-slate-700 hover:border-[#0D7A78]/40'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-borderSubtle text-slate-700">
                <th className="py-3 px-3 font-semibold">Severity</th>
                <th className="py-3 px-3 font-semibold">Timestamp</th>
                <th className="py-3 px-3 font-semibold">
                  Machine ID{' '}
                  <span className="font-normal text-slate-400">(Demo data)</span>
                </th>
                <th className="py-3 px-3 font-semibold">Risk level</th>
                <th className="py-3 px-3 font-semibold">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No alerts matching the selected severity filter.
                  </td>
                </tr>
              ) : (
                filtered.map((alert) => {
                  const sev = getSeverityStyle(alert.severity);
                  const isSelected = selectedAlert?.id === alert.id;
                  const riskColor =
                    alert.riskLevel === 'High'
                      ? 'text-red-600 dark:text-red-400'
                      : alert.riskLevel === 'Medium'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-[#0D7A78] dark:text-teal-400';

                  return (
                    <tr
                      key={alert.id}
                      onClick={() => setSelectedAlertId(alert.id)}
                      className={cn(
                        'cursor-pointer transition-colors',
                        isSelected
                          ? 'bg-teal-50/80 dark:bg-teal-500/10'
                          : 'hover:bg-slate-50'
                      )}
                      style={
                        isSelected
                          ? { boxShadow: 'inset 3px 0 0 #0D7A78' }
                          : undefined
                      }
                    >
                      <td className="py-3.5 px-3 font-bold whitespace-nowrap">
                        <span className={sev.text}>{alert.severity}</span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                        {formatFullDateTime(alert.timestamp)}
                      </td>
                      <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                        {alert.machineName}
                      </td>
                      <td className={cn('py-3.5 px-3 font-bold', riskColor)}>
                        {alert.riskLevel}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">
                        {alert.description}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right: Alert Details Inspector Panel */}
      <div className="xl:col-span-4 card-industrial p-5">
        {selectedAlert ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-600">
                  Alert details (Demo data)
                </p>
                <h2
                  className={cn(
                    'mt-2 text-xl font-bold',
                    getSeverityStyle(selectedAlert.severity).text
                  )}
                >
                  {selectedAlert.severity}
                </h2>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {selectedAlert.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAlertId('')}
                className="text-slate-400 hover:text-slate-700 p-1"
                aria-label="Clear selected alert"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-borderSubtle text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Machine ID (Demo data)</span>
                <button
                  type="button"
                  onClick={() => onSelectMachine(selectedAlert.machineId)}
                  className="font-semibold text-[#0D7A78] hover:underline"
                >
                  {selectedAlert.machineName}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Risk level</span>
                <span
                  className={cn(
                    'font-bold',
                    selectedAlert.riskLevel === 'High'
                      ? 'text-red-600 dark:text-red-400'
                      : selectedAlert.riskLevel === 'Medium'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-[#0D7A78]'
                  )}
                >
                  {selectedAlert.riskLevel}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">First detected</span>
                <span className="font-semibold text-slate-900">
                  {formatFullDateTime(selectedAlert.firstDetected)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Last updated</span>
                <span className="text-slate-600">
                  {formatFullDateTime(selectedAlert.lastUpdated)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <span
                  className={cn(
                    'font-bold',
                    selectedAlert.status === 'Active'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  )}
                >
                  {selectedAlert.status}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-borderSubtle space-y-2">
              <h3 className="text-xs font-bold text-slate-900">Description</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {selectedAlert.detailedDescription}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-900">
                Recommended action
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {selectedAlert.recommendedAction}
              </p>
            </div>

            {/* Bottom 3 Action Buttons */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                type="button"
                onClick={() => onAcknowledge(selectedAlert.id)}
                className="rounded-lg border border-[#0D7A78] bg-surface px-2.5 py-2 text-xs font-semibold text-[#0D7A78] hover:bg-[#0D7A78] hover:text-white transition-colors"
              >
                Review
              </button>
              <button
                type="button"
                onClick={() => onMarkInspected(selectedAlert.id)}
                className="rounded-lg border border-amber-400 bg-amber-50 px-2.5 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-500 hover:text-white transition-colors dark:bg-amber-500/15 dark:text-amber-300"
              >
                Mark inspected
              </button>
              <button
                type="button"
                onClick={() => onNotifySupervisor(selectedAlert)}
                className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white transition-colors dark:bg-red-500/15 dark:text-red-400"
              >
                Notify supervisor
              </button>
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-slate-500">
            Select an alert row from the table to inspect details and recommended
            actions.
          </div>
        )}
      </div>
    </div>
  );
}
