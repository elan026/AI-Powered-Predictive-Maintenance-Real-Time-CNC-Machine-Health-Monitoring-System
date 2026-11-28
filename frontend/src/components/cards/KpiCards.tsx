import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Factory,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { Alert, Machine } from '@/types';
import { cn } from '@/lib/utils';

interface KpiCardsProps {
  machines: Machine[];
  alerts: Alert[];
  onNavigateAlerts?: () => void;
  onNavigateMachines?: () => void;
}

export function KpiCards({
  machines,
  alerts,
  onNavigateAlerts,
  onNavigateMachines,
}: KpiCardsProps) {
  const totalMachines = machines.length;
  const healthyMachines = machines.filter((m) => m.status === 'Healthy').length;
  const atRiskMachines = machines.filter((m) => m.status !== 'Healthy').length;
  const activeAlerts = alerts.filter((a) => a.status === 'Active').length;

  const avgHealth =
    totalMachines > 0
      ? Math.round(
          machines.reduce((acc, m) => acc + m.healthScore, 0) / totalMachines
        )
      : 0;

  const cards = [
    {
      label: 'Total Machines',
      value: totalMachines,
      subtitle: 'Machines monitored',
      trend: '100% online',
      trendPositive: true,
      icon: Factory,
      accentBg: 'bg-sky-500/10 border-sky-500/20',
      iconColor: 'text-sky-400',
      valueColor: 'text-slate-100',
      onClick: onNavigateMachines,
    },
    {
      label: 'Healthy Machines',
      value: healthyMachines,
      subtitle: 'Operating normally',
      trend: `${avgHealth}% avg health`,
      trendPositive: true,
      icon: CheckCircle2,
      accentBg: 'bg-[#A3E635]/10 border-[#A3E635]/20',
      iconColor: 'text-[#A3E635]',
      valueColor: 'text-[#A3E635]',
      onClick: onNavigateMachines,
    },
    {
      label: 'Machines At Risk',
      value: atRiskMachines,
      subtitle: 'Requires attention',
      trend: atRiskMachines > 0 ? 'CNC-003 thermal drift' : 'Nominal',
      trendPositive: atRiskMachines === 0,
      icon: AlertTriangle,
      accentBg: 'bg-amber-500/10 border-amber-500/20',
      iconColor: 'text-amber-400',
      valueColor: atRiskMachines > 0 ? 'text-amber-400' : 'text-slate-100',
      onClick: onNavigateMachines,
    },
    {
      label: 'Active Alerts',
      value: activeAlerts,
      subtitle: 'Unresolved alerts',
      trend: activeAlerts > 0 ? 'Action required' : 'All acknowledged',
      trendPositive: activeAlerts === 0,
      icon: AlertOctagon,
      accentBg: 'bg-red-500/10 border-red-500/20',
      iconColor: 'text-red-400',
      valueColor: activeAlerts > 0 ? 'text-red-400' : 'text-slate-100',
      onClick: onNavigateAlerts,
    },
  ];

  return (
    <section aria-label="Fleet KPI summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            onClick={card.onClick}
            role={card.onClick ? 'button' : undefined}
            tabIndex={card.onClick ? 0 : undefined}
            onKeyDown={(e) => {
              if (card.onClick && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                card.onClick();
              }
            }}
            className={cn(
              'rounded-xl border border-borderSubtle bg-surface p-4 transition-colors',
              card.onClick &&
                'cursor-pointer hover:border-white/15 hover:bg-elevated/70 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A3E635]'
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-400">{card.label}</p>
                <p
                  className={cn(
                    'mt-2 text-3xl font-semibold tracking-tight tabular-nums',
                    card.valueColor
                  )}
                >
                  {card.value}
                </p>
              </div>
              <div
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-lg border',
                  card.accentBg
                )}
              >
                <Icon className={cn('h-5 w-5', card.iconColor)} />
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-borderSubtle flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">{card.subtitle}</span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 font-medium truncate',
                  card.trendPositive ? 'text-emerald-400' : 'text-amber-400'
                )}
              >
                {card.trendPositive ? (
                  <TrendingUp className="h-3 w-3 shrink-0" />
                ) : (
                  <TrendingDown className="h-3 w-3 shrink-0" />
                )}
                {card.trend}
              </span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
