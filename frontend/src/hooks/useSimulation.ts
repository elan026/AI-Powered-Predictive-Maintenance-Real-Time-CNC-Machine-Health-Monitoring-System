import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Alert,
  DashboardSettings,
  Machine,
  MachineStatus,
  OperationalStatus,
  PredictionRecord,
  SensorReading,
  SimulationSpeed,
  TimeRange,
  ToastMessage,
} from '@/types';
import {
  DEFAULT_SETTINGS,
  INITIAL_ALERTS,
  INITIAL_MACHINES,
  INITIAL_SIM_DATE_ISO,
  computeHealthAndProbability,
  generateHistoricalReadings,
  generateInitialPredictions,
} from '@/data/mockData';
import { machinePulseApi } from '@/services/api';

const SPEED_INTERVAL_MS: Record<SimulationSpeed, number> = {
  realtime: 3600_000,
  demo: 30_000,
  fast: 5_000,
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function useSimulation() {
  const isMockMode = machinePulseApi.isMockMode;

  const initialReadings = useMemo(
    () => (isMockMode ? generateHistoricalReadings() : []),
    [isMockMode]
  );
  const initialPredictions = useMemo(
    () => (isMockMode ? generateInitialPredictions(initialReadings) : []),
    [isMockMode, initialReadings]
  );

  const [machines, setMachines] = useState<Machine[]>(() =>
    isMockMode ? structuredClone(INITIAL_MACHINES) : []
  );
  const [readings, setReadings] = useState<SensorReading[]>(initialReadings);
  const [alerts, setAlerts] = useState<Alert[]>(() =>
    isMockMode ? structuredClone(INITIAL_ALERTS) : []
  );
  const [predictions, setPredictions] =
    useState<PredictionRecord[]>(initialPredictions);

  const [simDateIso, setSimDateIso] = useState<string>(() =>
    isMockMode ? INITIAL_SIM_DATE_ISO : new Date().toISOString()
  );
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [timeRange, setTimeRange] = useState<TimeRange>('7D');
  const [settings, setSettings] = useState<DashboardSettings>(() => {
    const savedTheme =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('machinepulse_theme_v2')
        : null;
    if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'slate') {
      return { ...DEFAULT_SETTINGS, theme: savedTheme };
    }
    return DEFAULT_SETTINGS;
  });
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLoadingDb, setIsLoadingDb] = useState<boolean>(!isMockMode);
  const [dbError, setDbError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [tickCount, setTickCount] = useState<number>(0);

  const simDateRef = useRef(simDateIso);
  simDateRef.current = simDateIso;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const addToast = useCallback(
    (
      title: string,
      description?: string,
      variant: ToastMessage['variant'] = 'info'
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove('dark', 'theme-slate', 'theme-light');
    if (settings.theme === 'dark') {
      html.classList.add('dark');
    } else if (settings.theme === 'slate') {
      html.classList.add('dark', 'theme-slate');
    } else {
      html.classList.add('theme-light');
    }
    try {
      window.localStorage.setItem('machinepulse_theme_v2', settings.theme);
    } catch {
      // ignore storage errors
    }
  }, [settings.theme]);

  const loadFromDatabase = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsLoadingDb(true);
    try {
      const [dbMachines, dbReadings, dbAlerts, dbPredictions] =
        await Promise.all([
          machinePulseApi.getMachines(),
          machinePulseApi.getSensorReadings(),
          machinePulseApi.getAlerts(),
          machinePulseApi.getPredictions(),
        ]);

      setMachines(dbMachines);
      setReadings(dbReadings);
      setAlerts(dbAlerts);
      setPredictions(dbPredictions);
      if (dbReadings.length > 0) {
        setSimDateIso(dbReadings[dbReadings.length - 1].timestamp);
      } else {
        setSimDateIso(new Date().toISOString());
      }
      setDbError(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to connect to Django / PostgreSQL API.';
      setDbError(msg);
    } finally {
      setIsLoadingDb(false);
    }
  }, []);

  // Initial load from PostgreSQL when VITE_USE_MOCK_DATA=false
  useEffect(() => {
    if (isMockMode) return;
    void loadFromDatabase(true);
  }, [isMockMode, loadFromDatabase]);

  const stepMockSimulation = useCallback(() => {
    const currentThresholds = settingsRef.current.thresholds;
    const nextDate = new Date(
      new Date(simDateRef.current).getTime() + 3600 * 1000
    ).toISOString();

    setSimDateIso(nextDate);
    setTickCount((c) => c + 1);

    const newReadingsBatch: SensorReading[] = [];
    const newPredictionsBatch: PredictionRecord[] = [];
    const generatedAlerts: Alert[] = [];

    setMachines((prevMachines) =>
      prevMachines.map((m, idx) => {
        const isHold = m.operationalStatus === 'HOLD';
        const isInspect = m.operationalStatus === 'INSPECT';
        const driftSign = Math.sin(Date.now() / 10000 + idx * 1.7);

        const tempDelta = isHold
          ? 0.25 + driftSign * 0.45
          : driftSign * 0.35 + (63.5 - m.temperature) * 0.04;
        const nextTemp = Number(
          clamp(m.temperature + tempDelta, 52, 95).toFixed(1)
        );

        const rpmDelta = Math.round(
          driftSign * 22 + ((isHold ? 1760 : 1850) - m.rpm) * 0.06
        );
        const nextRpm = clamp(m.rpm + rpmDelta, 1300, 2650);

        const torqueDelta = Number(
          (
            driftSign * 0.7 +
            ((isHold ? 54 : 32) - m.torque) * 0.06
          ).toFixed(1)
        );
        const nextTorque = Number(
          clamp(m.torque + torqueDelta, 15, 68).toFixed(1)
        );

        const wearIncrement = isHold ? 3 : isInspect ? 2 : 1;
        const nextWear = clamp(m.toolWear + wearIncrement, 10, 250);
        const nextWearPct = Math.round((nextWear / 250) * 100);

        const nextAirTemp = Number(
          clamp(m.airTemperature + driftSign * 0.15, 22, 32).toFixed(1)
        );

        const nextVibration = Number(
          clamp(
            m.vibration + driftSign * 0.08 + (isHold ? 0.04 : 0),
            0.8,
            5.0
          ).toFixed(2)
        );

        const nextParts = m.partsToday + (isHold ? 18 : isInspect ? 45 : 85);

        const { healthScore, failureProbability, failureMode } =
          computeHealthAndProbability(nextTemp, nextRpm, nextTorque, nextWear);

        let nextStatus: MachineStatus = 'Healthy';
        let nextOp: OperationalStatus = 'PASS';
        if (
          failureProbability >= currentThresholds.probCritical ||
          nextTemp >= currentThresholds.tempCritical
        ) {
          nextStatus = 'Critical';
          nextOp = 'HOLD';
        } else if (
          failureProbability >= currentThresholds.probWarning ||
          nextTemp >= currentThresholds.tempWarning ||
          nextWear >= currentThresholds.wearWarning
        ) {
          nextStatus = 'At Risk';
          nextOp = 'INSPECT';
        }

        if (
          failureProbability >= currentThresholds.probCritical &&
          m.failureProbability < currentThresholds.probCritical
        ) {
          generatedAlerts.push({
            id: `ALT-${Date.now()}-${m.id}-P`,
            severity: 'CRITICAL',
            machineId: m.id,
            machineName: m.name,
            description: 'High failure probability detected',
            detailedDescription: `Failure probability rose to ${failureProbability}%, exceeding the critical ${currentThresholds.probCritical}% limit.`,
            recommendedAction:
              'Pause machine at earliest safe opportunity and notify reliability supervisor.',
            riskLevel: 'High',
            metricLabel: 'Failure probability',
            metricValue: `${failureProbability}%`,
            timestamp: nextDate,
            firstDetected: nextDate,
            lastUpdated: nextDate,
            relativeTime: 'Just now',
            status: 'Active',
          });
        } else if (
          nextTemp >= currentThresholds.tempWarning &&
          m.temperature < currentThresholds.tempWarning
        ) {
          generatedAlerts.push({
            id: `ALT-${Date.now()}-${m.id}-T`,
            severity: 'WARNING',
            machineId: m.id,
            machineName: m.name,
            description: 'Spindle temperature rising',
            detailedDescription: `Process temperature reached ${nextTemp}°C (warning threshold: ${currentThresholds.tempWarning}°C).`,
            recommendedAction:
              'Inspect coolant flow and monitor spindle thermal drift.',
            riskLevel: 'Medium',
            metricLabel: 'Temperature',
            metricValue: `${nextTemp}°C`,
            timestamp: nextDate,
            firstDetected: nextDate,
            lastUpdated: nextDate,
            relativeTime: 'Just now',
            status: 'Active',
          });
        }

        newReadingsBatch.push({
          id: `${m.id}-${nextDate}`,
          machineId: m.id,
          timestamp: nextDate,
          temperature: nextTemp,
          airTemperature: nextAirTemp,
          rpm: nextRpm,
          torque: nextTorque,
          toolWear: nextWear,
          failureProbability,
          healthScore,
          predictedFailureType: failureMode,
        });

        newPredictionsBatch.push({
          id: `PRED-${Date.now()}-${m.id}`,
          machineId: m.id,
          timestamp: nextDate,
          modelVersion: m.mlModelVersion,
          failureProbability,
          predictedClass:
            failureProbability >= 65
              ? 'Imminent Failure'
              : failureProbability >= 35
              ? 'Failure Risk'
              : 'Normal',
          failureMode,
          confidence: Number((0.92 + (idx % 5) * 0.01).toFixed(2)),
          topContributingFactor:
            nextTemp >= 79
              ? 'Spindle Thermal Drift (+ΔT)'
              : nextWear >= 165
              ? 'Cumulative Tool Flank Wear'
              : nextTorque >= 45
              ? 'Axis Load Torque Spike'
              : 'Nominal Operating Envelope',
        });

        return {
          ...m,
          temperature: nextTemp,
          airTemperature: nextAirTemp,
          rpm: nextRpm,
          torque: nextTorque,
          toolWear: nextWear,
          toolWearPct: nextWearPct,
          vibration: nextVibration,
          partsToday: nextParts,
          healthScore,
          failureProbability,
          status: nextStatus,
          operationalStatus: nextOp,
          lastUpdated: nextDate,
        };
      })
    );

    if (newReadingsBatch.length > 0) {
      setReadings((prev) => [...prev, ...newReadingsBatch]);
    }
    if (newPredictionsBatch.length > 0) {
      setPredictions((prev) => [...newPredictionsBatch, ...prev].slice(0, 120));
    }
    if (generatedAlerts.length > 0) {
      setAlerts((prev) => [...generatedAlerts, ...prev]);
      generatedAlerts.forEach((a) => {
        addToast(
          `${a.severity}: ${a.machineName}`,
          `${a.description} (${a.metricValue})`,
          a.severity === 'CRITICAL' ? 'error' : 'warning'
        );
      });
    }
  }, [addToast]);

  const stepSimulation = useCallback(async () => {
    if (isMockMode) {
      stepMockSimulation();
      return;
    }

    try {
      await machinePulseApi.stepSimulationDb();
      setTickCount((c) => c + 1);
      await loadFromDatabase(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to step DB simulation.';
      setDbError(msg);
    }
  }, [isMockMode, stepMockSimulation, loadFromDatabase]);

  // Auto-step timer when running
  useEffect(() => {
    if (!isRunning) return;
    const intervalMs = SPEED_INTERVAL_MS[settings.simulationSpeed];
    const timer = window.setInterval(() => {
      void stepSimulation();
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isRunning, settings.simulationSpeed, stepSimulation]);

  // Background DB sync timer when in Live PostgreSQL mode
  useEffect(() => {
    if (isMockMode || settings.autoRefreshInterval <= 0) return;
    const timer = window.setInterval(() => {
      void loadFromDatabase(false);
    }, settings.autoRefreshInterval * 1000);
    return () => window.clearInterval(timer);
  }, [isMockMode, settings.autoRefreshInterval, loadFromDatabase]);

  const startSimulation = useCallback(() => {
    setIsRunning(true);
    addToast(
      'Monitoring running',
      isMockMode
        ? 'Hourly telemetry stream resumed.'
        : 'Live PostgreSQL + best_model.joblib stream resumed.',
      'success'
    );
  }, [addToast, isMockMode]);

  const pauseSimulation = useCallback(() => {
    setIsRunning(false);
    addToast('Monitoring paused', 'Automatic telemetry stepping is held.', 'info');
  }, [addToast]);

  const resetSimulation = useCallback(async () => {
    if (isMockMode) {
      setMachines(structuredClone(INITIAL_MACHINES));
      setReadings(initialReadings);
      setAlerts(structuredClone(INITIAL_ALERTS));
      setPredictions(initialPredictions);
      setSimDateIso(INITIAL_SIM_DATE_ISO);
      setTickCount(0);
      addToast(
        'Demo baseline restored',
        'Reset all 6 CNC machines and alerts to baseline.',
        'info'
      );
      return;
    }

    setIsRefreshing(true);
    try {
      await machinePulseApi.resetSimulationDb();
      setTickCount(0);
      await loadFromDatabase(false);
      addToast(
        'PostgreSQL baseline restored',
        'Regenerated 24h baseline using best_model.joblib.',
        'info'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Reset failed.';
      addToast('Reset failed', msg, 'error');
    } finally {
      setIsRefreshing(false);
    }
  }, [isMockMode, initialReadings, initialPredictions, addToast, loadFromDatabase]);

  const manualRefresh = useCallback(async () => {
    setIsRefreshing(true);
    if (isMockMode) {
      setTimeout(() => {
        stepMockSimulation();
        setIsRefreshing(false);
        addToast('Telemetry synced', 'Advanced simulation by +1 hour.', 'success');
      }, 300);
      return;
    }

    try {
      await machinePulseApi.stepSimulationDb();
      setTickCount((c) => c + 1);
      await loadFromDatabase(false);
      addToast(
        'PostgreSQL synced',
        'Stored new readings & best_model.joblib predictions.',
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed.';
      setDbError(msg);
      addToast('Sync failed', msg, 'error');
    } finally {
      setIsRefreshing(false);
    }
  }, [isMockMode, stepMockSimulation, loadFromDatabase, addToast]);

  const updateAlertStatus = useCallback(
    async (
      alertId: string,
      nextStatus: Alert['status'],
      actionLabel: string
    ) => {
      try {
        await machinePulseApi.acknowledgeAlert(alertId);
        if (!isMockMode) {
          await loadFromDatabase(false);
        } else {
          setAlerts((prev) =>
            prev.map((a) =>
              a.id === alertId
                ? {
                    ...a,
                    status: nextStatus,
                    acknowledgedAt: simDateRef.current,
                    acknowledgedBy: 'Operator Lead (OP)',
                  }
                : a
            )
          );
        }
        addToast(actionLabel, `Alert ${alertId} updated in database.`, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Alert update failed.';
        addToast('Update failed', msg, 'error');
      }
    },
    [addToast, isMockMode, loadFromDatabase]
  );

  const acknowledgeAlert = useCallback(
    (alertId: string) =>
      updateAlertStatus(alertId, 'Acknowledged', 'Alert acknowledged'),
    [updateAlertStatus]
  );

  const markAlertInspected = useCallback(
    (alertId: string) =>
      updateAlertStatus(alertId, 'Inspected', 'Marked as inspected'),
    [updateAlertStatus]
  );

  const updateSettings = useCallback(
    (next: DashboardSettings) => {
      setSettings(next);
      addToast('Settings saved', 'Monitoring configuration updated.', 'success');
    },
    [addToast]
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const nextTheme = prev.theme === 'light' ? 'dark' : 'light';
      addToast(
        `Switched to ${nextTheme === 'light' ? 'Light' : 'Dark'} mode`,
        'Dashboard appearance updated.',
        'info'
      );
      return { ...prev, theme: nextTheme };
    });
  }, [addToast]);

  const setSpeed = useCallback(
    (speed: SimulationSpeed) => {
      setSettings((prev) => ({ ...prev, simulationSpeed: speed }));
      const label =
        speed === 'realtime'
          ? 'Real-time (1h / hr)'
          : speed === 'demo'
          ? 'Demo (1h / 30s)'
          : 'Fast (1h / 5s)';
      addToast('Simulation speed changed', label, 'info');
    },
    [addToast]
  );

  return {
    isMockMode,
    isLoadingDb,
    dbError,
    reloadDatabase: () => loadFromDatabase(true),
    machines,
    readings,
    alerts,
    predictions,
    simDateIso,
    isRunning,
    timeRange,
    setTimeRange,
    settings,
    updateSettings,
    toggleTheme,
    setSpeed,
    isRefreshing,
    tickCount,
    toasts,
    addToast,
    dismissToast,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    stepSimulation,
    manualRefresh,
    acknowledgeAlert,
    markAlertInspected,
  };
}
