import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Shield,
  Sun,
} from 'lucide-react';
import type { DashboardSettings, NavPage, UserSession } from '@/types';
import { cn, formatFullDateTime } from '@/lib/utils';
import { HoverTooltip } from '@/components/ui/HoverTooltip';
import { machinePulseApi } from '@/services/api';

interface HeaderProps {
  activePage: NavPage;
  simDateIso: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenMobileNav: () => void;
  activeAlertsCount: number;
  onNavigateAlerts: () => void;
  onNavigateOverview: () => void;
  theme: DashboardSettings['theme'];
  onToggleTheme: () => void;
  showSimControls: boolean;
  onToggleSimControls: () => void;
  user: UserSession;
  onSwitchShift: (shift: 'Day' | 'Night') => void;
  onLogout: () => void;
}

const PAGE_TITLES: Record<NavPage, string> = {
  overview: 'Operator Overview',
  'live-machine': 'Live Machine View',
  'live-telemetry': 'Live Telemetry',
  'what-if-simulator': 'What-If Simulator',
  'production-quality': 'Production Quality',
  alerts: 'Alerts & Recommended Actions',
  'equipment-details': 'Equipment Details',
  'sensor-data': 'Historical Sensor Data',
  settings: 'Settings',
};

export function Header({
  activePage,
  simDateIso,
  isRefreshing,
  onRefresh,
  onOpenMobileNav,
  activeAlertsCount,
  onNavigateAlerts,
  onNavigateOverview,
  theme,
  onToggleTheme,
  showSimControls,
  onToggleSimControls,
  user,
  onSwitchShift,
  onLogout,
}: HeaderProps) {
  const title = PAGE_TITLES[activePage];
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-borderSubtle bg-surface/95 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Breadcrumb / Menu + Page Title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-borderSubtle bg-surface text-slate-600 hover:bg-slate-50"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div>
            {activePage === 'overview' && (
              <div className="flex items-center gap-1.5 text-xs mb-0.5">
                <button
                  type="button"
                  onClick={onNavigateOverview}
                  className="text-slate-500 hover:text-[#0D7A78]"
                >
                  Home
                </button>
                <span className="text-slate-400">/</span>
                <span className="font-medium text-[#0D7A78]">
                  Operator Overview
                </span>
              </div>
            )}
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
          </div>
        </div>

        {/* Right: Demo data pill, Shift, Date, Bell, Refresh, Theme, OP Avatar */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <HoverTooltip
            title="Simulation Controls"
            description="Click to expand or collapse the live AI4I telemetry simulator bar (Start, Pause, +1h Step, Reset, Speed)."
            align="center"
          >
            <button
              type="button"
              onClick={onToggleSimControls}
              className="inline-flex items-center gap-2 rounded-lg border border-borderSubtle bg-elevated px-3 py-1.5 text-xs font-medium text-[#0D7A78] hover:border-[#0D7A78]/40 transition-colors"
            >
              <span>
                {machinePulseApi.isMockMode
                  ? 'Demo data'
                  : 'Live PostgreSQL'}
              </span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 text-slate-500 transition-transform',
                  showSimControls && 'rotate-180'
                )}
              />
            </button>
          </HoverTooltip>

          <div className="hidden md:flex items-center gap-3 border-l border-borderSubtle pl-3 text-xs text-slate-600">
            <span>
              Shift:{' '}
              <strong className="font-semibold text-slate-900">
                {user.shift}
              </strong>
            </span>
            <HoverTooltip
              title="Current Simulation Time"
              description={`Plant clock: ${formatFullDateTime(simDateIso)} (AI4I hourly stream from Aug 1, 2026).`}
              align="center"
            >
              <span className="cursor-help border-l border-borderSubtle pl-3">
                Date: <strong className="font-semibold text-slate-900">Today</strong>
              </span>
            </HoverTooltip>
          </div>

          {/* Refresh / +1h Step */}
          <HoverTooltip
            title="Sync & Advance +1 Hour"
            description="Polls latest XGBoost predictions and advances simulation by 1 extra hour."
            align="right"
          >
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-borderSubtle bg-surface text-slate-600 hover:text-[#0D7A78] hover:border-[#0D7A78]/40 transition-colors disabled:opacity-50"
              aria-label="Sync and step +1 hour"
            >
              <RefreshCw
                className={cn('h-4 w-4', isRefreshing && 'animate-spin')}
              />
            </button>
          </HoverTooltip>

          {/* Theme toggle */}
          <HoverTooltip
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            description="Toggle workspace appearance between Light industrial mode and Dark mode."
            align="right"
          >
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-borderSubtle bg-surface text-slate-600 hover:text-[#0D7A78] hover:border-[#0D7A78]/40 transition-colors"
              aria-label="Toggle light or dark theme"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4 text-amber-400" />
              )}
            </button>
          </HoverTooltip>

          {/* Notification Bell */}
          <HoverTooltip
            title="Active Alerts"
            description={`${activeAlertsCount} active alert${activeAlertsCount === 1 ? '' : 's'} requiring operator review. Click to open Alerts.`}
            align="right"
          >
            <button
              type="button"
              onClick={onNavigateAlerts}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-borderSubtle bg-surface text-slate-700 hover:border-[#0D7A78]/40 transition-colors"
              aria-label="View active alerts"
            >
              <Bell className="h-4 w-4" />
              {activeAlertsCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {activeAlertsCount}
                </span>
              )}
            </button>
          </HoverTooltip>

          {/* Operator Avatar & Account Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((o) => !o)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0D7A78] text-xs font-bold text-white shadow-xs hover:bg-[#0B6664] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A78]"
              title={`${user.name} (${user.role}) — Click for account options`}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
            >
              {user.initials}
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl border border-borderSubtle bg-surface p-3 shadow-xl z-50"
              >
                <div className="flex items-center gap-3 pb-3 border-b border-borderSubtle">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0D7A78] text-xs font-bold text-white">
                    {user.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] font-medium text-[#0D7A78] truncate">
                      {user.role}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="py-2.5 border-b border-borderSubtle space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Shield className="h-3.5 w-3.5 text-[#0D7A78]" />
                      ID: {user.employeeId}
                    </span>
                    <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-400">
                      Signed In
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-600">Shift</span>
                    <div className="inline-flex rounded-md border border-borderSubtle bg-elevated p-0.5">
                      {(['Day', 'Night'] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => onSwitchShift(s)}
                          className={cn(
                            'rounded px-2 py-0.5 text-[11px] font-semibold transition-colors',
                            user.shift === s
                              ? 'bg-[#0D7A78] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onLogout();
                  }}
                  className="mt-2 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out / Switch User
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
