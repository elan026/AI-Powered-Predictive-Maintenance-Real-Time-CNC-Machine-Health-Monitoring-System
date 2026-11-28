import type {
  Alert,
  Machine,
  PredictionRecord,
  SensorReading,
  WhatIfInput,
  WhatIfResult,
} from '@/types';
import {
  INITIAL_ALERTS,
  INITIAL_MACHINES,
  computeHealthAndProbability,
  generateHistoricalReadings,
  generateInitialPredictions,
} from '@/data/mockData';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== 'false';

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
 * Service layer separating UI from Django REST API / mock data.
 * Set VITE_USE_MOCK_DATA=false in .env when Django backend is live at VITE_API_BASE_URL.
 */
export const machinePulseApi = {
  apiBaseUrl: API_BASE_URL,
  isMockMode: USE_MOCK_DATA,

  async getMachines(): Promise<Machine[]> {
    if (USE_MOCK_DATA) {
      return structuredClone(INITIAL_MACHINES);
    }
    return fetchJson<Machine[]>('/machines/');
  },

  async getSensorReadings(machineId?: string): Promise<SensorReading[]> {
    if (USE_MOCK_DATA) {
      const all = generateHistoricalReadings();
      return machineId ? all.filter((r) => r.machineId === machineId) : all;
    }
    const query = machineId ? `?machine_id=${encodeURIComponent(machineId)}` : '';
    return fetchJson<SensorReading[]>(`/sensor-readings/${query}`);
  },

  async getAlerts(): Promise<Alert[]> {
    if (USE_MOCK_DATA) {
      return structuredClone(INITIAL_ALERTS);
    }
    return fetchJson<Alert[]>('/alerts/');
  },

  async acknowledgeAlert(alertId: string): Promise<{ status: string; id: string }> {
    if (USE_MOCK_DATA) {
      return { status: 'Acknowledged', id: alertId };
    }
    return fetchJson<{ status: string; id: string }>(
      `/alerts/${encodeURIComponent(alertId)}/acknowledge/`,
      { method: 'POST' }
    );
  },

  async getPredictions(readings?: SensorReading[]): Promise<PredictionRecord[]> {
    if (USE_MOCK_DATA) {
      return generateInitialPredictions(readings ?? generateHistoricalReadings());
    }
    return fetchJson<PredictionRecord[]>('/predictions/');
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

    // Local browser AI4I simulator matching ml_handoff/predict_failure.py (threshold 0.30)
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
