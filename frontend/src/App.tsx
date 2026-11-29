import { useState } from 'react';
import type { NavPage, UserSession } from '@/types';
import { useSimulation } from '@/hooks/useSimulation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Login } from '@/pages/Login';
import { Overview } from '@/pages/Overview';
import { LiveMachineView } from '@/pages/LiveMachineView';
import { LiveTelemetry } from '@/pages/LiveTelemetry';
import { WhatIfSimulator } from '@/pages/WhatIfSimulator';
import { ProductionQuality } from '@/pages/ProductionQuality';
import { EquipmentDetails } from '@/pages/EquipmentDetails';
import { Alerts } from '@/pages/Alerts';
import { SensorData } from '@/pages/SensorData';
import { Settings } from '@/pages/Settings';
import { ToastContainer } from '@/components/ui/ToastContainer';

const STORAGE_USER_KEY = 'machinepulse_user_session';

function loadSavedUser(): UserSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export function App() {
  const [user, setUser] = useState<UserSession | null>(() => loadSavedUser());
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [selectedMachineId, setSelectedMachineId] = useState<string>('CNC-001');

  const sim = useSimulation();

  const handleLogin = (session: UserSession) => {
    setUser(session);
    try {
      window.localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(session));
    } catch {
      // ignore storage errors
    }
    sim.addToast(
      `Welcome, ${session.name}`,
      `Signed in as ${session.role} (${session.shift} Shift).`,
      'success'
    );
  };

  const handleLogout = () => {
    setUser(null);
    setActivePage('overview');
    try {
      window.localStorage.removeItem(STORAGE_USER_KEY);
    } catch {
      // ignore storage errors
    }
    sim.addToast('Signed out', 'Session ended cleanly.', 'info');
  };

  const handleSwitchShift = (shift: 'Day' | 'Night') => {
    if (!user) return;
    const updated = { ...user, shift };
    setUser(updated);
    try {
      window.localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    sim.addToast('Shift updated', `Active shift switched to ${shift}.`, 'info');
  };

  const handleSelectMachineFromOverview = (machineId: string) => {
    setSelectedMachineId(machineId);
    setActivePage('equipment-details');
  };

  const activeAlertsCount = sim.alerts.filter((a) => a.status === 'Active').length;

  return (
    <>
      {!user ? (
        <Login
          theme={sim.settings.theme}
          onToggleTheme={sim.toggleTheme}
          onLogin={handleLogin}
        />
      ) : (
        <DashboardLayout
          activePage={activePage}
          onNavigate={setActivePage}
          simDateIso={sim.simDateIso}
          isRunning={sim.isRunning}
          speed={sim.settings.simulationSpeed}
          tickCount={sim.tickCount}
          onRefresh={sim.manualRefresh}
          isRefreshing={sim.isRefreshing}
          onStartSim={sim.startSimulation}
          onPauseSim={sim.pauseSimulation}
          onResetSim={sim.resetSimulation}
          onStepSim={sim.stepSimulation}
          onSpeedChange={sim.setSpeed}
          activeAlertsCount={activeAlertsCount}
          theme={sim.settings.theme}
          onToggleTheme={sim.toggleTheme}
          user={user}
          onSwitchShift={handleSwitchShift}
          onLogout={handleLogout}
        >
          {!sim.isMockMode && sim.isLoadingDb && sim.machines.length === 0 ? (
            <div className="card-industrial p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-900">
                Connecting to PostgreSQL &amp; ML Inference API...
              </p>
              <p className="text-xs text-slate-500">
                Fetching CNC machines, sensor readings, predictions, and alerts from Django REST API.
              </p>
            </div>
          ) : !sim.isMockMode && sim.dbError && sim.machines.length === 0 ? (
            <div className="card-industrial p-6 border-l-4 border-l-red-600 space-y-3">
              <h2 className="text-sm font-bold text-red-700 dark:text-red-400">
                Backend / PostgreSQL API Unreachable
              </h2>
              <p className="text-xs text-slate-600">
                {sim.dbError} — Start the Django server with{' '}
                <code className="font-mono text-[#0D7A78]">
                  python backend/manage.py runserver
                </code>{' '}
                and retry.
              </p>
              <button
                type="button"
                onClick={() => void sim.reloadDatabase()}
                className="rounded-lg bg-[#0D7A78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B6664] transition-colors"
              >
                Retry Database Connection
              </button>
            </div>
          ) : activePage === 'overview' ? (
            <Overview
              machines={sim.machines}
              readings={sim.readings}
              alerts={sim.alerts}
              onSelectMachine={handleSelectMachineFromOverview}
              onNavigate={setActivePage}
              onContinueProduction={() => {
                sim.addToast(
                  'Production flow confirmed',
                  'Continuing steady monitoring across all 6 CNC lines.',
                  'success'
                );
                setActivePage('live-machine');
              }}
            />
          ) : activePage === 'live-machine' ? (
            <LiveMachineView
              machines={sim.machines}
              selectedMachineId={selectedMachineId}
              onSelectMachine={setSelectedMachineId}
              onAction={(title, desc, variant) =>
                sim.addToast(title, desc, variant ?? 'info')
              }
            />
          ) : activePage === 'live-telemetry' ? (
            <LiveTelemetry
              machines={sim.machines}
              readings={sim.readings}
              selectedMachineId={selectedMachineId}
              onSelectMachine={setSelectedMachineId}
            />
          ) : activePage === 'what-if-simulator' ? (
            <WhatIfSimulator
              machines={sim.machines}
              onToast={sim.addToast}
            />
          ) : activePage === 'production-quality' ? (
            <ProductionQuality
              machines={sim.machines}
              onAction={(title, desc, variant) =>
                sim.addToast(title, desc, variant ?? 'info')
              }
            />
          ) : activePage === 'equipment-details' ? (
            <EquipmentDetails
              machines={sim.machines}
              selectedMachineId={selectedMachineId}
              onSelectMachine={setSelectedMachineId}
              onAction={(title, desc, variant) =>
                sim.addToast(title, desc, variant ?? 'info')
              }
            />
          ) : activePage === 'alerts' ? (
            <Alerts
              alerts={sim.alerts}
              onAcknowledge={sim.acknowledgeAlert}
              onMarkInspected={sim.markAlertInspected}
              onNotifySupervisor={(alert) =>
                sim.addToast(
                  'Supervisor notified',
                  `Escalated ${alert.machineName} (${alert.description}).`,
                  'warning'
                )
              }
              onSelectMachine={handleSelectMachineFromOverview}
            />
          ) : activePage === 'sensor-data' ? (
            <SensorData
              readings={sim.readings}
              onSelectMachine={handleSelectMachineFromOverview}
              onExportSuccess={(count) =>
                sim.addToast(
                  'CSV exported',
                  `Downloaded ${count.toLocaleString()} sensor telemetry records.`,
                  'success'
                )
              }
            />
          ) : (
            <Settings settings={sim.settings} onSave={sim.updateSettings} />
          )}
        </DashboardLayout>
      )}

      <ToastContainer toasts={sim.toasts} onDismiss={sim.dismissToast} />
    </>
  );
}

export default App;
