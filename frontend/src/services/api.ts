import type {
  Alert,
  Machine,
  PredictionRecord,
  SensorReading,
} from '@/types';
import {
  INITIAL_ALERTS,
  INITIAL_MACHINES,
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
};
