import {
  Activity,
  AlertTriangle,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  FlaskConical,
  LayoutDashboard,
  Settings,
  Wrench,
  X,
} from 'lucide-react';
import type { NavPage } from '@/types';
import { cn } from '@/lib/utils';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeAlertsCount: number;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'live-machine', label: 'Live Machine View', icon: Cpu },
  { id: 'live-telemetry', label: 'Live Telemetry', icon: Activity },
  { id: 'what-if-simulator', label: 'What-If Simulator', icon: FlaskConical },
  { id: 'production-quality', label: 'Production Quality', icon: CheckSquare },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
  { id: 'equipment-details', label: 'Equipment Details', icon: Wrench },
  { id: 'sensor-data', label: 'Sensor Data', icon: Database },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  activeAlertsCount,
}: SidebarProps) {
  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const sidebarContent = (
    <div
      className="flex h-full flex-col text-slate-200 select-none border-r"
      style={{
        backgroundColor: 'var(--sidebar-bg)',
        borderColor: 'var(--sidebar-border)',
      }}
    >
      {/* Brand Header */}
      <div className="flex items-start justify-between px-5 pt-6 pb-5">
        <div className="min-w-0">
          {!collapsed ? (
            <>
              <h1 className="text-[19px] font-bold tracking-tight text-white leading-tight">
                CNC Cutting Machine
              </h1>
              <p className="mt-1 text-xs font-medium text-[#14B8A6]">
                Predictive Maintenance
              </p>
            </>
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0D7A78] text-white font-bold text-sm">
              MP
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 py-2 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const showAlertDot = item.id === 'alerts' && activeAlertsCount > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={collapsed ? item.label : undefined}
              className={cn(
                'relative flex w-full items-center gap-3 px-5 py-3 text-[13.5px] font-medium transition-all focus:outline-none',
                isActive
                  ? 'text-white font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.05]',
                collapsed && 'justify-center px-2'
              )}
              style={
                isActive
                  ? {
                      background:
                        'linear-gradient(90deg, rgba(13, 122, 120, 0.45) 0%, rgba(13, 122, 120, 0.92) 100%)',
                      boxShadow: 'inset 3px 0 0 #2DD4BF',
                    }
                  : undefined
              }
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  isActive ? 'text-white' : 'text-slate-400'
                )}
              />
              {!collapsed && (
                <span className="flex-1 text-left truncate">{item.label}</span>
              )}
              {showAlertDot && (
                <span
                  className={cn(
                    'h-3 w-3 rounded-full bg-red-500 ring-2 ring-[#061822] shrink-0',
                    collapsed && 'absolute right-2 top-2 h-2.5 w-2.5'
                  )}
                  title={`${activeAlertsCount} active alerts`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Operational Status */}
      {!collapsed && (
        <div className="px-5 py-4 border-t border-white/10 text-[11px] text-slate-400 space-y-1">
          <div className="flex items-center gap-2 text-slate-200 font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            All systems operational
          </div>
          <p className="text-slate-400">XGBoost AI4I v2.4 · 6 CNC units</p>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-all duration-200',
          collapsed ? 'w-[72px]' : 'w-60'
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
