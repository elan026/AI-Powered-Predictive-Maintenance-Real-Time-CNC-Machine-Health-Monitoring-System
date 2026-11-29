import type {
  Alert,
  AlertSeverity,
  FailureMode,
  Machine,
  MachineStatus,
  OperationalStatus,
  PredictionRecord,
  SensorReading,
  WhatIfInput,
  WhatIfResult,
} from '@/types';
import {
  INITIAL_ALERTS,
  INITIAL_MACHINES,
  generateHistoricalReadings,
  generateInitialPredictions,
  computeHealthAndProbability,
} from '@/data/mockData';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== 'false';

interface DjangoMachineDto {
  id: number;
  machine_code: string;
  machine_name: string;
  location: string;
  status: 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'OFFLINE';
  created_at: string;
}

interface DjangoSensorReadingDto {
  id: number;
  machine: number;
  machine_code: string;
  timestamp: string;
  air_temperature: number;
  process_temperature: number;
  air_temperature_celsius: number;
  process_temperature_celsius: number;
  rotational_speed: number;
  torque: number;
  tool_wear: number;
}

interface DjangoPredictionDto {
  id: number;
  machine_code: string;
  timestamp: string;
  failure_probability: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  predicted_failure: boolean;
  failure_type: string;
  health_score: number;
  created_at: string;
}

interface DjangoAlertDto {
  id: number;
  machine: number;
  machine_code: string;
  prediction: number | null;
  severity: 'WARNING' | 'HIGH' | 'CRITICAL';
  message: string;
  acknowledged: boolean;
  created_at: string;
}

const MACHINE_META: Record<
  string,
  { modelType: string; ai4iProductType: 'L' | 'M' | 'H'; inServiceDate: string }
> = {
  'CNC-001': {
    modelType: 'High-precision CNC machining center (Haas VF-4SS)',
    ai4iProductType: 'L',
    inServiceDate: '2024-03-14',
  },
  'CNC-002': {
    modelType: 'DMG MORI CMX 1100V Vertical Mill',
    ai4iProductType: 'H',
    inServiceDate: '2023-11-08',
  },
  'CNC-003': {
    modelType: 'Mazak VCN-530C Spindle Center',
    ai4iProductType: 'M',
    inServiceDate: '2024-06-21',
  },
  'CNC-004': {
    modelType: 'Okuma GENOS M560-V 5-Axis',
    ai4iProductType: 'M',
    inServiceDate: '2024-01-19',
  },
  'CNC-005': {
    modelType: 'Makino F5 High-Speed Spindle',
    ai4iProductType: 'L',
    inServiceDate: '2022-09-10',
  },
  'CNC-006': {
    modelType: 'Doosan DNM 5700 Machining Center',
    ai4iProductType: 'H',
    inServiceDate: '2025-01-05',
  },
};

function mapFailureMode(raw: string | undefined | null): FailureMode {
  const val = (raw ?? 'None').toUpperCase();
  if (val === 'HDF' || val === 'HEAT_DISSIPATION') return 'HDF';
  if (val === 'TWF' || val === 'TOOL_WEAR') return 'TWF';
  if (val === 'PWF' || val === 'POWER') return 'PWF';
  if (val === 'OSF' || val === 'OVERSTRAIN') return 'OSF';
  return 'None';
}

function mapMachineStatus(
  status: DjangoMachineDto['status'],
  riskLevel?: DjangoPredictionDto['risk_level']
): { status: MachineStatus; operationalStatus: OperationalStatus } {
  const key = riskLevel ?? status;
  if (key === 'CRITICAL' || key === 'HIGH') {
    return { status: 'Critical', operationalStatus: 'HOLD' };
  }
  if (key === 'WARNING' || key === 'MEDIUM') {
    return { status: 'At Risk', operationalStatus: 'INSPECT' };
  }
  return { status: 'Healthy', operationalStatus: 'PASS' };
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

/**
 * Service layer connecting the React UI to Django REST + PostgreSQL + best_model.joblib.
 */
export const machinePulseApi = {
  apiBaseUrl: API_BASE_URL,
  isMockMode: USE_MOCK_DATA,

  async getMachines(): Promise<Machine[]> {
    if (USE_MOCK_DATA) {
      return structuredClone(INITIAL_MACHINES);
    }

    const [machinesDto, latestSensorsDto, latestPredictionsDto] =
      await Promise.all([
        fetchJson<DjangoMachineDto[]>('/machines/'),
        fetchJson<DjangoSensorReadingDto[]>('/sensors/latest/'),
        fetchJson<DjangoPredictionDto[]>('/predictions/latest/'),
      ]);

    const sensorByCode = new Map(
      latestSensorsDto.map((s) => [s.machine_code, s])
    );
    const predByCode = new Map(
      latestPredictionsDto.map((p) => [p.machine_code, p])
    );

    return machinesDto.map((m) => {
      const s = sensorByCode.get(m.machine_code);
      const p = predByCode.get(m.machine_code);
      const meta = MACHINE_META[m.machine_code] ?? {
        modelType: 'CNC Machining Center',
        ai4iProductType: 'M' as const,
        inServiceDate: m.created_at.slice(0, 10),
      };

      const tempC = s?.process_temperature_celsius ?? 35.0;
      const airTempC = s?.air_temperature_celsius ?? 25.0;
      const rpm = s?.rotational_speed ?? 1500;
      const torque = s?.torque ?? 32.0;
      const toolWear = Math.round(s?.tool_wear ?? 0);
      const toolWearPct = Math.min(100, Math.round((toolWear / 250) * 100));
      const failureProb = p ? Math.round(p.failure_probability * 100) : 0;
      const healthScore = p?.health_score ?? 100;
      const mapped = mapMachineStatus(m.status, p?.risk_level);

      const vibration = Number(
        (
          1.0 +
          (failureProb / 100) * 2.8 +
          Math.max(0, torque - 35) * 0.025
        ).toFixed(2)
      );
      const feedRate = Math.max(55, Math.min(95, Math.round(90 - failureProb * 0.35)));
      const cycleTime = Number((24 + (failureProb / 100) * 9.5).toFixed(1));

      return {
        id: m.machine_code,
        name: m.machine_name,
        modelType: meta.modelType,
        location: m.location || 'Shop Floor',
        status: mapped.status,
        operationalStatus: mapped.operationalStatus,
        partsToday: Math.max(250, Math.round(2400 - failureProb * 18)),
        healthScore,
        failureProbability: failureProb,
        temperature: Number(tempC.toFixed(1)),
        airTemperature: Number(airTempC.toFixed(1)),
        rpm,
        torque: Number(torque.toFixed(1)),
        toolWear,
        toolWearPct,
        feedRate,
        vibration,
        cycleTime,
        lastUpdated: s?.timestamp ?? m.created_at,
        mlModelVersion: 'RF-AI4I (best_model.joblib)',
        ai4iProductType: meta.ai4iProductType,
        inServiceDate: meta.inServiceDate,
        powerStatus: 'Normal',
        coolantStatus: tempC >= 40 ? 'Warm' : 'Normal',
        airPressureStatus: 'Normal',
      };
    });
  },

  async getSensorReadings(machineId?: string): Promise<SensorReading[]> {
    if (USE_MOCK_DATA) {
      const all = generateHistoricalReadings();
      return machineId ? all.filter((r) => r.machineId === machineId) : all;
    }

    const query = machineId
      ? `?machine_id=${encodeURIComponent(machineId)}&limit=600`
      : '?limit=600';

    const [readingsDto, predictionsDto] = await Promise.all([
      fetchJson<DjangoSensorReadingDto[]>(`/sensors/${query}`),
      fetchJson<DjangoPredictionDto[]>('/predictions/history/'),
    ]);

    const predByKey = new Map<string, DjangoPredictionDto>();
    predictionsDto.forEach((p) => {
      predByKey.set(`${p.machine_code}::${p.timestamp}`, p);
    });

    // Return chronological order for charts & historical slicing
    return [...readingsDto]
      .reverse()
      .map((r) => {
        const pred = predByKey.get(`${r.machine_code}::${r.timestamp}`);
        return {
          id: `${r.machine_code}-${r.id}`,
          machineId: r.machine_code,
          timestamp: r.timestamp,
          temperature: Number(r.process_temperature_celsius.toFixed(1)),
          airTemperature: Number(r.air_temperature_celsius.toFixed(1)),
          rpm: r.rotational_speed,
          torque: Number(r.torque.toFixed(1)),
          toolWear: Math.round(r.tool_wear),
          failureProbability: pred
            ? Math.round(pred.failure_probability * 100)
            : 0,
          healthScore: pred?.health_score ?? 100,
          predictedFailureType: mapFailureMode(pred?.failure_type),
        };
      });
  },

  async getAlerts(): Promise<Alert[]> {
    if (USE_MOCK_DATA) {
      return structuredClone(INITIAL_ALERTS);
    }

    const [alertsDto, machinesDto, latestPreds] = await Promise.all([
      fetchJson<DjangoAlertDto[]>('/alerts/'),
      fetchJson<DjangoMachineDto[]>('/machines/'),
      fetchJson<DjangoPredictionDto[]>('/predictions/latest/'),
    ]);

    const machineNameByCode = new Map(
      machinesDto.map((m) => [m.machine_code, m.machine_name])
    );
    const predByCode = new Map(latestPreds.map((p) => [p.machine_code, p]));

    return alertsDto.map((a) => {
      const severity: AlertSeverity =
        a.severity === 'CRITICAL' || a.severity === 'HIGH'
          ? 'CRITICAL'
          : 'WARNING';
      const pred = predByCode.get(a.machine_code);
      const probPct = pred ? Math.round(pred.failure_probability * 100) : null;

      return {
        id: String(a.id),
        severity,
        machineId: a.machine_code,
        machineName: machineNameByCode.get(a.machine_code) ?? a.machine_code,
        description: a.message,
        detailedDescription: `${a.message} Generated by best_model.joblib inference and persisted in PostgreSQL.`,
        recommendedAction:
          severity === 'CRITICAL'
            ? 'Hold machine at next safe stop and inspect spindle, torque load, and cutting edge.'
            : 'Inspect tool condition and monitor thermal/torque trend during next cycle.',
        riskLevel:
          severity === 'CRITICAL'
            ? 'High'
            : severity === 'WARNING'
            ? 'Medium'
            : 'Low',
        metricLabel: 'Failure probability',
        metricValue: probPct !== null ? `${probPct}%` : a.severity,
        timestamp: a.created_at,
        firstDetected: a.created_at,
        lastUpdated: a.created_at,
        relativeTime: formatRelativeTime(a.created_at),
        status: a.acknowledged ? 'Acknowledged' : 'Active',
        acknowledgedAt: a.acknowledged ? a.created_at : undefined,
        acknowledgedBy: a.acknowledged ? 'Operator (DB)' : undefined,
      };
    });
  },

  async acknowledgeAlert(alertId: string): Promise<{ status: string; id: string }> {
    if (USE_MOCK_DATA) {
      return { status: 'Acknowledged', id: alertId };
    }
    const res = await fetchJson<{ message: string; alert: DjangoAlertDto }>(
      `/alerts/${encodeURIComponent(alertId)}/acknowledge/`,
      { method: 'POST' }
    );
    return { status: 'Acknowledged', id: String(res.alert.id) };
  },

  async getPredictions(readings?: SensorReading[]): Promise<PredictionRecord[]> {
    if (USE_MOCK_DATA) {
      return generateInitialPredictions(readings ?? generateHistoricalReadings());
    }

    const predsDto = await fetchJson<DjangoPredictionDto[]>('/predictions/history/');
    return predsDto.slice(0, 120).map((p) => {
      const probPct = Math.round(p.failure_probability * 100);
      const predictedClass: PredictionRecord['predictedClass'] =
        probPct >= 65
          ? 'Imminent Failure'
          : probPct >= 30
          ? 'Failure Risk'
          : 'Normal';
      return {
        id: `PRED-${p.id}`,
        machineId: p.machine_code,
        timestamp: p.timestamp,
        modelVersion: 'best_model.joblib',
        failureProbability: probPct,
        predictedClass,
        failureMode: mapFailureMode(p.failure_type),
        confidence: Number(Math.max(0.5, 1 - Math.abs(0.3 - p.failure_probability) * 0.2).toFixed(2)),
        topContributingFactor:
          p.failure_type === 'TWF'
            ? 'Cumulative Tool Flank Wear'
            : p.failure_type === 'HDF'
            ? 'Spindle Thermal Drift (+ΔT)'
            : p.failure_type === 'PWF'
            ? 'Mechanical Power Envelope'
            : p.failure_type === 'OSF'
            ? 'Axis Torque Overstrain'
            : 'Nominal Operating Envelope',
      };
    });
  },

  async stepSimulationDb(): Promise<{ records_created: number }> {
    return fetchJson<{ records_created: number }>('/simulation/step/', {
      method: 'POST',
    });
  },

  async resetSimulationDb(): Promise<void> {
    await fetchJson('/simulation/reset/', { method: 'POST' });
    await fetchJson('/simulation/fast-forward/', { method: 'POST' });
  },

  async getModelStatus(): Promise<{
    modelLoaded: boolean;
    threshold: number;
    modelPath: string | null;
    error: string | null;
  }> {
    const data = await fetchJson<{
      model_loaded: boolean;
      threshold: number;
      model_path: string | null;
      error: string | null;
    }>('/predict/model-status/');
    return {
      modelLoaded: data.model_loaded,
      threshold: data.threshold,
      modelPath: data.model_path,
      error: data.error,
    };
  },

  async runWhatIfInference(
    input: WhatIfInput,
    mode: 'auto' | 'live' | 'local' = 'auto'
  ): Promise<WhatIfResult> {
    const shouldCallBackend =
      mode === 'live' || (mode === 'auto' && !USE_MOCK_DATA);

    if (shouldCallBackend) {
      const res = await fetchJson<{
        failure_probability: number;
        raw_score: number;
        threshold: number;
        threshold_pct: number;
        prediction: 0 | 1;
        status: 'FAILURE ALERT' | 'NORMAL';
        risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
        health_score: number;
        failure_mode: WhatIfResult['failureMode'];
        inference_source: WhatIfResult['inferenceSource'];
        model_loaded: boolean;
        model_path: string | null;
        model_note: string | null;
        input_kelvin: WhatIfResult['inputKelvin'];
        diagnostics: {
          temperature_delta_k: number;
          power_watts: number;
          overstrain_index: number;
        };
      }>('/predict/what-if/', {
        method: 'POST',
        body: JSON.stringify({
          product_type: input.productType,
          unit: input.unit,
          air_temperature: input.airTemperature,
          process_temperature: input.processTemperature,
          rotational_speed: input.rotationalSpeed,
          torque: input.torque,
          tool_wear: input.toolWear,
        }),
      });

      return {
        failureProbability: res.failure_probability,
        rawScore: res.raw_score,
        threshold: res.threshold,
        thresholdPct: res.threshold_pct,
        prediction: res.prediction,
        status: res.status,
        riskLevel: res.risk_level,
        healthScore: res.health_score,
        failureMode: res.failure_mode,
        inferenceSource: res.inference_source,
        modelLoaded: res.model_loaded,
        modelPath: res.model_path,
        modelNote: res.model_note,
        inputKelvin: res.input_kelvin,
        diagnostics: {
          temperatureDeltaK: res.diagnostics.temperature_delta_k,
          powerWatts: res.diagnostics.power_watts,
          overstrainIndex: res.diagnostics.overstrain_index,
        },
      };
    }

    const airTempC =
      input.unit === 'kelvin' ? input.airTemperature - 273.15 : input.airTemperature;
    const processTempC =
      input.unit === 'kelvin'
        ? input.processTemperature - 273.15
        : input.processTemperature;
    const airTempK = airTempC + 273.15;
    const processTempK = processTempC + 273.15;

    const { healthScore, failureProbability, failureMode } =
      computeHealthAndProbability(
        processTempC,
        input.rotationalSpeed,
        input.torque,
        input.toolWear
      );

    const rawScore = Number((failureProbability / 100).toFixed(4));
    const threshold = 0.3;
    const prediction: 0 | 1 = rawScore >= threshold ? 1 : 0;
    const riskLevel: WhatIfResult['riskLevel'] =
      rawScore < 0.25
        ? 'LOW'
        : rawScore < 0.5
        ? 'MEDIUM'
        : rawScore < 0.75
        ? 'HIGH'
        : 'CRITICAL';

    const powerWatts = Number(
      (input.torque * input.rotationalSpeed * ((2 * Math.PI) / 60)).toFixed(1)
    );

    return {
      failureProbability,
      rawScore,
      threshold,
      thresholdPct: 30,
      prediction,
      status: prediction === 1 ? 'FAILURE ALERT' : 'NORMAL',
      riskLevel,
      healthScore,
      failureMode: prediction === 1 ? failureMode : 'None',
      inferenceSource: 'local_simulator',
      modelLoaded: false,
      modelPath: null,
      modelNote:
        'Running local browser simulator (VITE_USE_MOCK_DATA=true). Switch mode to Live Model API to call Django / best_model.joblib.',
      inputKelvin: {
        Type: input.productType,
        'Air temperature [K]': Number(airTempK.toFixed(2)),
        'Process temperature [K]': Number(processTempK.toFixed(2)),
        'Rotational speed [rpm]': Math.round(input.rotationalSpeed),
        'Torque [Nm]': Number(input.torque.toFixed(2)),
        'Tool wear [min]': Number(input.toolWear.toFixed(1)),
      },
      diagnostics: {
        temperatureDeltaK: Number((processTempK - airTempK).toFixed(2)),
        powerWatts,
        overstrainIndex: Number((input.torque * input.toolWear).toFixed(1)),
      },
    };
  },
};
