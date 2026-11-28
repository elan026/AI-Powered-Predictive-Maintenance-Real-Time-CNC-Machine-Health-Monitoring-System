export type MachineStatus = 'Healthy' | 'At Risk' | 'Critical';

export type OperationalStatus = 'PASS' | 'INSPECT' | 'HOLD';

export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export type AlertStatus = 'Active' | 'Inspected' | 'Acknowledged';

export type TimeRange = '24H' | '7D' | '30D' | 'ALL';

export type SimulationSpeed = 'realtime' | 'demo' | 'fast';

export type NavPage =
  | 'overview'
  | 'live-machine'
  | 'live-telemetry'
  | 'what-if-simulator'
  | 'production-quality'
  | 'alerts'
  | 'equipment-details'
  | 'sensor-data'
  | 'settings';

export type FailureMode = 'None' | 'HDF' | 'TWF' | 'PWF' | 'OSF';

export interface Machine {
  id: string;
  name: string;
  modelType: string;
  location: string;
  status: MachineStatus;
  operationalStatus: OperationalStatus;
  partsToday: number;
  healthScore: number;
  failureProbability: number;
  temperature: number;
  airTemperature: number;
  rpm: number;
  torque: number;
  toolWear: number;
  toolWearPct: number;
  feedRate: number;
  vibration: number;
  cycleTime: number;
  lastUpdated: string;
  mlModelVersion: string;
  ai4iProductType: 'L' | 'M' | 'H';
  inServiceDate: string;
  powerStatus: string;
  coolantStatus: string;
  airPressureStatus: string;
}

export interface SensorReading {
  id: string;
  machineId: string;
  timestamp: string;
  temperature: number;
  airTemperature: number;
  rpm: number;
  torque: number;
  toolWear: number;
  failureProbability: number;
  healthScore: number;
  predictedFailureType: FailureMode;
}

export interface Alert {
  id: string;
  severity: AlertSeverity;
  machineId: string;
  machineName: string;
  description: string;
  detailedDescription: string;
  recommendedAction: string;
  riskLevel: 'High' | 'Medium' | 'Low';
  metricLabel: string;
  metricValue: string;
  timestamp: string;
  firstDetected: string;
  lastUpdated: string;
  relativeTime: string;
  status: AlertStatus;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
}

export interface PredictionRecord {
  id: string;
  machineId: string;
  timestamp: string;
  modelVersion: string;
  failureProbability: number;
  predictedClass: 'Normal' | 'Failure Risk' | 'Imminent Failure';
  failureMode: FailureMode;
  confidence: number;
  topContributingFactor: string;
}

export interface BatchTraceabilityRow {
  batchId: string;
  pass?: 'PASS' | 'INSPECT';
  inspect?: 'PASS' | 'INSPECT' | 'HOLD';
  hold?: 'HOLD' | '';
}

export interface QualityCheckpoint {
  id: string;
  label: string;
  status: 'pass' | 'warn';
  detail: string;
}

export interface MaintenanceTimelineItem {
  id: string;
  task: string;
  dateLabel: string;
  status: OperationalStatus;
}

export interface PartWearItem {
  id: string;
  part: string;
  wearLevel: number;
  lastReplaced: string;
}

export interface AlertThresholds {
  tempWarning: number;
  tempCritical: number;
  wearWarning: number;
  wearCritical: number;
  probWarning: number;
  probCritical: number;
}

export interface DashboardSettings {
  simulationSpeed: SimulationSpeed;
  autoRefreshInterval: number;
  thresholds: AlertThresholds;
  theme: 'light' | 'dark' | 'slate';
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

export interface UserSession {
  employeeId: string;
  name: string;
  email: string;
  role: 'Operator Lead' | 'Reliability Engineer' | 'Floor Supervisor';
  initials: string;
  shift: 'Day' | 'Night';
}

export type TemperatureUnit = 'celsius' | 'kelvin';

export interface WhatIfInput {
  productType: 'L' | 'M' | 'H';
  unit: TemperatureUnit;
  airTemperature: number;
  processTemperature: number;
  rotationalSpeed: number;
  torque: number;
  toolWear: number;
}

export type InferenceSource =
  | 'joblib_model'
  | 'heuristic_fallback'
  | 'local_simulator';

export interface WhatIfResult {
  failureProbability: number;
  rawScore: number;
  threshold: number;
  thresholdPct: number;
  prediction: 0 | 1;
  status: 'FAILURE ALERT' | 'NORMAL';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  healthScore: number;
  failureMode: FailureMode;
  inferenceSource: InferenceSource;
  modelLoaded: boolean;
  modelPath: string | null;
  modelNote: string | null;
  inputKelvin: {
    Type: 'L' | 'M' | 'H';
    'Air temperature [K]': number;
    'Process temperature [K]': number;
    'Rotational speed [rpm]': number;
    'Torque [Nm]': number;
    'Tool wear [min]': number;
  };
  diagnostics: {
    temperatureDeltaK: number;
    powerWatts: number;
    overstrainIndex: number;
  };
}

export interface WhatIfScenarioRecord {
  id: string;
  label: string;
  timestamp: string;
  input: WhatIfInput;
  result: WhatIfResult;
}
