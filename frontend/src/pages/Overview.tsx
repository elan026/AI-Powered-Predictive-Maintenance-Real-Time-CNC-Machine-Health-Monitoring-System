import { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Alert, Machine, NavPage, SensorReading } from '@/types';
import { cn, getOperationalBadgeStyle, getSeverityStyle } from '@/lib/utils';

interface OverviewProps {
  machines: Machine[];
  readings: SensorReading[];
  alerts: Alert[];
  onSelectMachine: (machineId: string) => void;
  onNavigate: (page: NavPage) => void;
  onContinueProduction: () => void;
}

export function Overview({
  machines,
  readings,
  alerts,
  onSelectMachine,
  onNavigate,
  onContinueProduction,
}: OverviewProps) {
  const holdCount = machines.filter((m) => m.operationalStatus === 'HOLD').length;
  const activeAlerts = alerts.filter((a) => a.status === 'Active');

  // Build 7-day Risk Trend series matching the Risk Trend visual
  const riskTrendData = useMemo(() => {
    if (readings.length === 0) return [];
    const latestMs = new Date(readings[readings.length - 1].timestamp).getTime();
    const hourMs = 3600 * 1000;
    const labels = [
      { daysAgo: 7, label: '7d ago' },
      { daysAgo: 6, label: '6d ago' },
      { daysAgo: 5, label: '5d ago' },
      { daysAgo: 4, label: '4d ago' },
      { daysAgo: 3, label: '3d ago' },
      { daysAgo: 2.5, label: '2.5d ago' },
      { daysAgo: 2, label: '2d ago' },
      { daysAgo: 1, label: '1d ago' },
      { daysAgo: 0, label: 'Today' },
    ];

    return labels.map((pt) => {
      const targetMs = latestMs - pt.daysAgo * 24 * hourMs;
      // Find max failure probability across fleet near this timestamp
      let maxRisk = 22;
      let minDiff = Infinity;
      const windowReadings: SensorReading[] = [];

      for (let i = Math.max(0, readings.length - 1200); i < readings.length; i++) {
        const diff = Math.abs(new Date(readings[i].timestamp).getTime() - targetMs);
        if (diff <= 4 * hourMs) {
          windowReadings.push(readings[i]);
        }
        if (diff < minDiff) {
          minDiff = diff;
        }
      }

      if (windowReadings.length > 0) {
        maxRisk = Math.max(...windowReadings.map((r) => r.failureProbability));
      }

      // Smooth curve anchored to current fleet peak on Today
      if (pt.daysAgo === 0) {
        const avgTopRisk = Math.round(
          machines.reduce((acc, m) => acc + m.failureProbability, 0) /
            Math.max(1, machines.length)
        );
        maxRisk = Math.max(36, avgTopRisk + 6);
      }

      return {
        label: pt.label,
        risk: Math.min(95, Math.max(12, maxRisk)),
      };
    });
  }, [readings, machines]);

  return (
    <div className="space-y-5">
      {/* Top Row: WHAT TO DO NEXT + MACHINE STATUS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: WHAT TO DO NEXT */}
        <div className="lg:col-span-5 card-industrial border-l-4 border-l-[#0D7A78] p-6 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              WHAT TO DO NEXT
            </p>
            <h2 className="mt-4 text-2xl sm:text-[26px] font-bold leading-snug tracking-tight text-slate-900">
              {holdCount > 1
                ? 'Elevated risk detected. Review hold units.'
                : 'Machine condition is stable. Quality is in spec.'}
            </h2>
            <p className="mt-3 text-base text-slate-600">
              {holdCount > 1
                ? 'Inspect critical alerts before resuming affected lines.'
                : 'Keep monitoring and maintain steady flow.'}
            </p>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={onContinueProduction}
              className="rounded-lg border border-[#0D7A78] bg-surface px-5 py-2.5 text-sm font-semibold text-[#0D7A78] hover:bg-[#0D7A78] hover:text-white transition-colors"
            >
              Continue production
            </button>
          </div>
        </div>

        {/* Right: MACHINE STATUS (DEMO DATA) */}
        <div className="lg:col-span-7 card-industrial p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              MACHINE STATUS (DEMO DATA)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('live-machine')}
              className="text-xs font-medium text-[#0D7A78] hover:underline"
            >
              Live Machine View
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {machines.map((machine) => {
              const opStyle = getOperationalBadgeStyle(machine.operationalStatus);

              return (
                <button
                  key={machine.id}
                  type="button"
                  onClick={() => onSelectMachine(machine.id)}
                  className="text-left rounded-lg border border-borderSubtle bg-elevated/60 p-3.5 hover:border-[#0D7A78]/50 hover:bg-surface transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A78]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn('h-2.5 w-2.5 rounded-full shrink-0', opStyle.dot)}
                    />
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {machine.name}
                    </span>
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-slate-500">Status</p>
                      <p
                        className={cn(
                          'mt-0.5 text-sm font-bold tracking-wide',
                          opStyle.text
                        )}
                      >
                        {machine.operationalStatus}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-500">Parts Today</p>
                      <p
                        className={cn(
                          'mt-0.5 text-lg font-bold tabular-nums leading-none',
                          machine.operationalStatus === 'HOLD'
                            ? 'text-red-600 dark:text-red-400'
                            : machine.operationalStatus === 'INSPECT'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-[#0D7A78] dark:text-teal-400'
                        )}
                      >
                        {machine.partsToday.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: RISK TREND + ALERTS SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: RISK TREND (DEMO DATA) */}
        <div className="lg:col-span-7 card-industrial p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              RISK TREND (DEMO DATA)
            </h2>
            <span className="text-[11px] text-slate-500">
              7-day ML failure risk trajectory
            </span>
          </div>

          <div className="relative h-64 w-full">
            {/* Inline zone labels */}
            <div className="pointer-events-none absolute left-14 top-4 z-10 text-xs font-semibold text-red-700 dark:text-red-400">
              High Risk
            </div>
            <div className="pointer-events-none absolute left-14 top-[42%] z-10 text-xs font-semibold text-amber-700 dark:text-amber-400">
              Medium Risk
            </div>
            <div className="pointer-events-none absolute left-14 bottom-12 z-10 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Low Risk
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={riskTrendData}
                margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
              >
                <ReferenceArea y1={70} y2={100} fill="#EF4444" fillOpacity={0.12} />
                <ReferenceArea y1={35} y2={70} fill="#F59E0B" fillOpacity={0.12} />
                <ReferenceArea y1={0} y2={35} fill="#10B981" fillOpacity={0.12} />
                <CartesianGrid
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeDasharray="3 3"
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
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                  formatter={(value: number) => [`${value}%`, 'Risk Level']}
                />
                <Line
                  type="monotone"
                  dataKey="risk"
                  stroke="#0D7A78"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0D7A78', strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#0D7A78' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: ALERTS SUMMARY (DEMO DATA) */}
        <div className="lg:col-span-5 card-industrial p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-4">
              ALERTS SUMMARY (DEMO DATA)
            </h2>

            <div className="flex flex-col sm:flex-row sm:items-start gap-6">
              {/* Big Alert Count */}
              <div className="shrink-0">
                <p className="text-5xl font-bold text-red-600 dark:text-red-400 tabular-nums leading-none">
                  {activeAlerts.length}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Active alerts
                </p>
                <p className="text-xs text-slate-500">Require attention</p>
              </div>

              {/* Active Alert Items */}
              <div className="flex-1 space-y-3 min-w-0">
                {activeAlerts.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    No active alerts. All CNC lines operating within thresholds.
                  </p>
                ) : (
                  activeAlerts.slice(0, 3).map((alert) => {
                    const sev = getSeverityStyle(alert.severity);
                    return (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => onNavigate('alerts')}
                        className="flex w-full items-stretch gap-3 text-left group hover:bg-slate-50 rounded-md p-1 -m-1 transition-colors"
                      >
                        <span
                          className={cn(
                            'w-1 rounded-full shrink-0',
                            sev.barColor
                          )}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-[#0D7A78]">
                            {alert.machineName}
                          </p>
                          <p className="text-xs text-slate-600 truncate">
                            {alert.description}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="text-xs font-semibold text-[#0D7A78] hover:underline"
            >
              View all alerts
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
