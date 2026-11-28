import { useState, type ReactNode } from 'react';
import type {
  DashboardSettings,
  NavPage,
  SimulationSpeed,
  UserSession,
} from '@/types';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { Header } from '@/components/header/Header';
import { SimulationControlBar } from '@/components/header/SimulationControlBar';

interface DashboardLayoutProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  simDateIso: string;
  isRunning: boolean;
  speed: SimulationSpeed;
  tickCount: number;
  onRefresh: () => void;
  isRefreshing: boolean;
  onStartSim: () => void;
  onPauseSim: () => void;
  onResetSim: () => void;
  onStepSim: () => void;
  onSpeedChange: (speed: SimulationSpeed) => void;
  activeAlertsCount: number;
  theme: DashboardSettings['theme'];
  onToggleTheme: () => void;
  user: UserSession;
  onSwitchShift: (shift: 'Day' | 'Night') => void;
  onLogout: () => void;
  children: ReactNode;
}

export function DashboardLayout({
  activePage,
  onNavigate,
  simDateIso,
  isRunning,
  speed,
  tickCount,
  onRefresh,
  isRefreshing,
  onStartSim,
  onPauseSim,
  onResetSim,
  onStepSim,
  onSpeedChange,
  activeAlertsCount,
  theme,
  onToggleTheme,
  user,
  onSwitchShift,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showSimControls, setShowSimControls] = useState(true);

  return (
    <div className="min-h-screen flex bg-canvas text-slate-900">
      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        activeAlertsCount={activeAlertsCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activePage={activePage}
          simDateIso={simDateIso}
          isRefreshing={isRefreshing}
          onRefresh={onRefresh}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          activeAlertsCount={activeAlertsCount}
          onNavigateAlerts={() => onNavigate('alerts')}
          onNavigateOverview={() => onNavigate('overview')}
          theme={theme}
          onToggleTheme={onToggleTheme}
          showSimControls={showSimControls}
          onToggleSimControls={() => setShowSimControls((v) => !v)}
          user={user}
          onSwitchShift={onSwitchShift}
          onLogout={onLogout}
        />

        {showSimControls && (
          <SimulationControlBar
            isRunning={isRunning}
            speed={speed}
            tickCount={tickCount}
            simDateIso={simDateIso}
            onStart={onStartSim}
            onPause={onPauseSim}
            onReset={onResetSim}
            onStep={onStepSim}
            onSpeedChange={onSpeedChange}
          />
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
