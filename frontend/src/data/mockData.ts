import type {
  Alert,
  BatchTraceabilityRow,
  DashboardSettings,
  FailureMode,
  Machine,
  MaintenanceTimelineItem,
  PartWearItem,
  PredictionRecord,
  QualityCheckpoint,
  SensorReading,
} from '@/types';

export const SIMULATION_START_ISO = '2026-08-01T00:00:00.000Z';
export const INITIAL_SIM_DATE_ISO = '2026-11-28T21:00:00.000Z';

export const DEFAULT_SETTINGS: DashboardSettings = {
  simulationSpeed: 'demo',
  autoRefreshInterval: 30,
  thresholds: {
    tempWarning: 78,
    tempCritical: 88,
    wearWarning: 165,
    wearCritical: 220,
    probWarning: 45,
    probCritical: 70,
  },
  theme: 'light',
};

export const INITIAL_MACHINES: Machine[] = [
  {
    id: 'CNC-001',
    name: 'CNC Machine 01',
    modelType: 'High-precision CNC machining center (Haas VF-4SS)',
    location: 'Bay A · Line 01',
    status: 'Healthy',
    operationalStatus: 'PASS',
    partsToday: 2450,
    healthScore: 96,
    failureProbability: 12,
    temperature: 56.4,
    airTemperature: 24.6,
    rpm: 2450,
    torque: 18.6,
    toolWear: 77,
    toolWearPct: 32,
    feedRate: 86,
    vibration: 1.28,
    cycleTime: 24.7,
    lastUpdated: INITIAL_SIM_DATE_ISO,
    mlModelVersion: 'XGBoost-AI4I-v2.4',
    ai4iProductType: 'L',
    inServiceDate: '2024-03-14',
    powerStatus: 'Normal',
    coolantStatus: 'Normal',
    airPressureStatus: 'Normal',
  },
  {
    id: 'CNC-002',
    name: 'CNC Machine 02',
    modelType: 'DMG MORI CMX 1100V Vertical Mill',
    location: 'Bay A · Line 02',
    status: 'At Risk',
    operationalStatus: 'INSPECT',
    partsToday: 1870,
    healthScore: 76,
    failureProbability: 46,
    temperature: 68.2,
    airTemperature: 25.1,
    rpm: 1520,
    torque: 41.7,
    toolWear: 168,
    toolWearPct: 70,
    feedRate: 79,
    vibration: 2.15,
    cycleTime: 27.4,
    lastUpdated: INITIAL_SIM_DATE_ISO,
    mlModelVersion: 'XGBoost-AI4I-v2.4',
    ai4iProductType: 'H',
    inServiceDate: '2023-11-08',
    powerStatus: 'Normal',
    coolantStatus: 'Normal',
    airPressureStatus: 'Normal',
  },
  {
    id: 'CNC-003',
    name: 'CNC Machine 03',
    modelType: 'Mazak VCN-530C Spindle Center',
    location: 'Bay B · Line 01',
    status: 'Healthy',
    operationalStatus: 'PASS',
    partsToday: 2120,
    healthScore: 92,
    failureProbability: 14,
    temperature: 61.5,
    airTemperature: 24.9,
    rpm: 1620,
    torque: 34.2,
    toolWear: 96,
    toolWearPct: 40,
    feedRate: 84,
    vibration: 1.42,
    cycleTime: 25.1,
    lastUpdated: INITIAL_SIM_DATE_ISO,
    mlModelVersion: 'XGBoost-AI4I-v2.4',
    ai4iProductType: 'M',
    inServiceDate: '2024-06-21',
    powerStatus: 'Normal',
    coolantStatus: 'Normal',
    airPressureStatus: 'Normal',
  },
  {
    id: 'CNC-004',
    name: 'CNC Machine 04',
    modelType: 'Okuma GENOS M560-V 5-Axis',
    location: 'Bay B · Line 02',
    status: 'At Risk',
    operationalStatus: 'INSPECT',
    partsToday: 1560,
    healthScore: 74,
    failureProbability: 52,
    temperature: 79.4,
    airTemperature: 26.2,
    rpm: 1710,
    torque: 45.8,
    toolWear: 154,
    toolWearPct: 64,
    feedRate: 76,
    vibration: 2.41,
    cycleTime: 28.9,
    lastUpdated: INITIAL_SIM_DATE_ISO,
    mlModelVersion: 'XGBoost-AI4I-v2.4',
    ai4iProductType: 'M',
    inServiceDate: '2024-01-19',
    powerStatus: 'Normal',
    coolantStatus: 'Warm',
    airPressureStatus: 'Normal',
  },
  {
    id: 'CNC-005',
    name: 'CNC Machine 05',
    modelType: 'Makino F5 High-Speed Spindle',
    location: 'Bay C · Line 01',
    status: 'Critical',
    operationalStatus: 'HOLD',
    partsToday: 680,
    healthScore: 54,
    failureProbability: 78,
    temperature: 84.8,
    airTemperature: 28.6,
    rpm: 1760,
    torque: 54.3,
    toolWear: 231,
    toolWearPct: 92,
    feedRate: 62,
    vibration: 4.12,
    cycleTime: 33.4,
    lastUpdated: INITIAL_SIM_DATE_ISO,
    mlModelVersion: 'XGBoost-AI4I-v2.4',
    ai4iProductType: 'L',
    inServiceDate: '2022-09-10',
    powerStatus: 'Normal',
    coolantStatus: 'Low Flow',
    airPressureStatus: 'Normal',
  },
  {
    id: 'CNC-006',
    name: 'CNC Machine 06',
    modelType: 'Doosan DNM 5700 Machining Center',
    location: 'Bay C · Line 02',
    status: 'Healthy',
    operationalStatus: 'PASS',
    partsToday: 2310,
    healthScore: 94,
    failureProbability: 9,
    temperature: 59.8,
    airTemperature: 24.4,
    rpm: 1890,
    torque: 29.4,
    toolWear: 84,
    toolWearPct: 35,
    feedRate: 88,
    vibration: 1.19,
    cycleTime: 24.2,
    lastUpdated: INITIAL_SIM_DATE_ISO,
    mlModelVersion: 'XGBoost-AI4I-v2.4',
    ai4iProductType: 'H',
    inServiceDate: '2025-01-05',
    powerStatus: 'Normal',
    coolantStatus: 'Normal',
    airPressureStatus: 'Normal',
  },
];

export const INITIAL_ALERTS: Alert[] = [
  {
    id: 'ALT-1001',
    severity: 'CRITICAL',
    machineId: 'CNC-005',
    machineName: 'CNC Machine 05',
    description: 'High vibration detected',
    detailedDescription:
      'Vibration levels on the spindle have exceeded normal operating range (4.12 mm/s vs 2.50 mm/s limit). Continued operation may cause bearing or tool holder damage.',
    recommendedAction:
      'Stop machine at earliest safe opportunity. Inspect spindle assembly and balance.',
    riskLevel: 'High',
    metricLabel: 'Vibration',
    metricValue: '4.12 mm/s',
    timestamp: '2026-11-28T20:58:00.000Z',
    firstDetected: '2026-11-28T20:42:00.000Z',
    lastUpdated: '2026-11-28T20:58:00.000Z',
    relativeTime: '2 minutes ago',
    status: 'Active',
  },
  {
    id: 'ALT-1002',
    severity: 'WARNING',
    machineId: 'CNC-002',
    machineName: 'CNC Machine 02',
    description: 'Tool wear above threshold',
    detailedDescription:
      'Cumulative cutting edge wear has reached 168 min (70% life). Dimensional drift risk increases above 180 min.',
    recommendedAction:
      'Schedule carbide insert inspection before next production batch.',
    riskLevel: 'Medium',
    metricLabel: 'Tool wear',
    metricValue: '168 min',
    timestamp: '2026-11-28T20:48:00.000Z',
    firstDetected: '2026-11-28T20:30:00.000Z',
    lastUpdated: '2026-11-28T20:48:00.000Z',
    relativeTime: '12 minutes ago',
    status: 'Active',
  },
  {
    id: 'ALT-1003',
    severity: 'WARNING',
    machineId: 'CNC-004',
    machineName: 'CNC Machine 04',
    description: 'Spindle temperature rising',
    detailedDescription:
      'Process spindle temperature climbed to 79.4°C with elevated axis torque (45.8 Nm).',
    recommendedAction:
      'Verify coolant flow pressure and monitor thermal trend over next 30 minutes.',
    riskLevel: 'Medium',
    metricLabel: 'Temperature',
    metricValue: '79.4°C',
    timestamp: '2026-11-28T20:32:00.000Z',
    firstDetected: '2026-11-28T20:10:00.000Z',
    lastUpdated: '2026-11-28T20:32:00.000Z',
    relativeTime: '28 minutes ago',
    status: 'Active',
  },
  {
    id: 'ALT-1004',
    severity: 'INFO',
    machineId: 'CNC-003',
    machineName: 'CNC Machine 03',
    description: 'Scheduled maintenance due soon',
    detailedDescription:
      'Preventive 500-hour spindle lubrication check is scheduled in 18 operating hours.',
    recommendedAction:
      'Confirm lubrication kit readiness with maintenance planning.',
    riskLevel: 'Low',
    metricLabel: 'Interval',
    metricValue: '18h remaining',
    timestamp: '2026-11-28T19:32:00.000Z',
    firstDetected: '2026-11-28T19:32:00.000Z',
    lastUpdated: '2026-11-28T19:32:00.000Z',
    relativeTime: '1 hour ago',
    status: 'Acknowledged',
    acknowledgedAt: '2026-11-28T19:45:00.000Z',
    acknowledgedBy: 'Operator Lead',
  },
  {
    id: 'ALT-1005',
    severity: 'CRITICAL',
    machineId: 'CNC-005',
    machineName: 'CNC Machine 05',
    description: 'Feed rate anomaly detected',
    detailedDescription:
      'XGBoost classifier flagged heat dissipation & overstrain risk (HDF/OSF) as feed rate dropped to 62%.',
    recommendedAction:
      'Hold current part batch and clear chip load from cutting zone.',
    riskLevel: 'High',
    metricLabel: 'Failure probability',
    metricValue: '78%',
    timestamp: '2026-11-28T18:47:00.000Z',
    firstDetected: '2026-11-28T18:40:00.000Z',
    lastUpdated: '2026-11-28T18:47:00.000Z',
    relativeTime: '2 hours ago',
    status: 'Acknowledged',
    acknowledgedAt: '2026-11-28T19:05:00.000Z',
    acknowledgedBy: 'Supervisor',
  },
];

export const INITIAL_BATCHES: BatchTraceabilityRow[] = [
  { batchId: 'BATCH-250501-01', pass: 'PASS', inspect: 'INSPECT', hold: '' },
  { batchId: 'BATCH-250501-02', pass: 'PASS', inspect: 'PASS', hold: '' },
  { batchId: 'BATCH-250501-03', pass: 'INSPECT', inspect: 'INSPECT', hold: 'HOLD' },
  { batchId: 'BATCH-250501-04', pass: 'PASS', inspect: 'PASS', hold: '' },
  { batchId: 'BATCH-250501-05', pass: 'PASS', inspect: 'INSPECT', hold: '' },
];

export const QUALITY_CHECKPOINTS: QualityCheckpoint[] = [
  { id: 'qc-1', label: 'Dimensional check', status: 'pass', detail: 'Within tolerance' },
  { id: 'qc-2', label: 'Surface finish', status: 'pass', detail: 'Within specification' },
  { id: 'qc-3', label: 'Tool condition', status: 'warn', detail: 'Monitor wear' },
  { id: 'qc-4', label: 'Component fit', status: 'pass', detail: 'Within specification' },
  { id: 'qc-5', label: 'Visual inspection', status: 'warn', detail: 'Monitor closely' },
];

export const MAINTENANCE_TIMELINE: MaintenanceTimelineItem[] = [
  { id: 'mt-1', task: 'Tool Replacement', dateLabel: 'Nov 24, 2026', status: 'PASS' },
  { id: 'mt-2', task: 'Spindle Inspection', dateLabel: 'Nov 18, 2026', status: 'PASS' },
  { id: 'mt-3', task: 'Coolant System Check', dateLabel: 'Nov 12, 2026', status: 'PASS' },
  { id: 'mt-4', task: 'Vibration Analysis', dateLabel: 'Nov 04, 2026', status: 'PASS' },
];

export const PARTS_WEAR_ITEMS: PartWearItem[] = [
  { id: 'pw-1', part: 'Cutting Tool', wearLevel: 32, lastReplaced: 'Nov 24, 2026' },
  { id: 'pw-2', part: 'Spindle Bearing', wearLevel: 18, lastReplaced: 'Sep 15, 2026' },
  { id: 'pw-3', part: 'Coolant Filter', wearLevel: 45, lastReplaced: 'Oct 29, 2026' },
  { id: 'pw-4', part: 'Linear Guide', wearLevel: 22, lastReplaced: 'Aug 19, 2026' },
];

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function computeHealthAndProbability(
  temperature: number,
  rpm: number,
  torque: number,
  toolWear: number
): { healthScore: number; failureProbability: number; failureMode: FailureMode } {
  const tempStress = Math.max(0, (temperature - 64) / 24);
  const wearStress = Math.max(0, (toolWear - 120) / 120);
  const torqueStress = Math.max(0, (torque - 38) / 20);
  const rpmStress = Math.max(0, (rpm - 2200) / 500);

  const combined =
    tempStress * 0.35 + wearStress * 0.35 + torqueStress * 0.2 + rpmStress * 0.1;

  const failureProbability = Math.round(
    Math.min(98, Math.max(4, combined * 82 + 4))
  );
  const healthScore = Math.round(
    Math.min(99, Math.max(15, 100 - failureProbability * 0.58))
  );

  let failureMode: FailureMode = 'None';
  if (failureProbability >= 42) {
    if (temperature >= 79 && torque >= 45) failureMode = 'HDF';
    else if (toolWear >= 195) failureMode = 'TWF';
    else if (torque * rpm > 88000) failureMode = 'PWF';
    else failureMode = 'OSF';
  }

  return { healthScore, failureProbability, failureMode };
}

export function generateHistoricalReadings(): SensorReading[] {
  const startMs = new Date(SIMULATION_START_ISO).getTime();
  const endMs = new Date(INITIAL_SIM_DATE_ISO).getTime();
  const hourMs = 3600 * 1000;
  const totalHours = Math.floor((endMs - startMs) / hourMs);

  const readings: SensorReading[] = [];

  for (let h = 0; h <= totalHours; h++) {
    const timestamp = new Date(startMs + h * hourMs).toISOString();
    const progress = h / totalHours;
    const dailyCycle = Math.sin((h % 24) * (Math.PI / 12));

    INITIAL_MACHINES.forEach((machine, idx) => {
      const isFinalHour = h === totalHours;

      if (isFinalHour) {
        const failureMode: FailureMode =
          machine.id === 'CNC-005' ? 'HDF' : machine.id === 'CNC-002' ? 'TWF' : 'None';
        readings.push({
          id: `${machine.id}-${h}`,
          machineId: machine.id,
          timestamp,
          temperature: machine.temperature,
          airTemperature: machine.airTemperature,
          rpm: machine.rpm,
          torque: machine.torque,
          toolWear: machine.toolWear,
          failureProbability: machine.failureProbability,
          healthScore: machine.healthScore,
          predictedFailureType: failureMode,
        });
        return;
      }

      const n1 = seededNoise(h * 13 + idx * 97) - 0.5;
      const n2 = seededNoise(h * 29 + idx * 53) - 0.5;
      const n3 = seededNoise(h * 41 + idx * 71) - 0.5;

      const hoursFromEnd = totalHours - h;
      // Create realistic spike 2d ago (48h ago) matching the Risk Trend curve
      const spike2dAgo =
        machine.id === 'CNC-005'
          ? Math.exp(-Math.pow((hoursFromEnd - 48) / 18, 2)) * 18
          : 0;
      const degradationRamp =
        machine.id === 'CNC-005'
          ? Math.max(0, 1 - hoursFromEnd / 96)
          : machine.id === 'CNC-004'
          ? Math.max(0, 1 - hoursFromEnd / 72) * 0.65
          : 0;

      const temperature = Number(
        (
          machine.temperature -
          (machine.id === 'CNC-005' ? 14 : 1.5) +
          degradationRamp * 14 +
          spike2dAgo * 0.7 +
          dailyCycle * 1.4 +
          n1 * 2.1
        ).toFixed(1)
      );

      const airTemperature = Number(
        (24.4 + dailyCycle * 1.1 + n2 * 0.8 + degradationRamp * 2.5).toFixed(1)
      );

      const rpm = Math.round(machine.rpm + dailyCycle * 32 + n2 * 55);

      const torque = Number(
        (
          machine.torque -
          (machine.id === 'CNC-005' ? 10 : 1) +
          degradationRamp * 10 +
          n3 * 2.8
        ).toFixed(1)
      );

      const cycleWear = Math.round(
        20 +
          (((h + idx * 39) % 210) / 210) *
            (machine.toolWear - 20 + progress * 12) +
          degradationRamp * 25
      );
      const toolWear = Math.min(245, Math.max(12, cycleWear));

      const { healthScore, failureProbability, failureMode } =
        computeHealthAndProbability(temperature, rpm, torque, toolWear);

      readings.push({
        id: `${machine.id}-${h}`,
        machineId: machine.id,
        timestamp,
        temperature,
        airTemperature,
        rpm,
        torque,
        toolWear,
        failureProbability,
        healthScore,
        predictedFailureType: failureMode,
      });
    });
  }

  return readings;
}

export function generateInitialPredictions(
  readings: SensorReading[]
): PredictionRecord[] {
  const recent = readings.slice(-48).reverse();
  return recent.map((r, i) => {
    const predictedClass =
      r.failureProbability >= 65
        ? 'Imminent Failure'
        : r.failureProbability >= 35
        ? 'Failure Risk'
        : 'Normal';

    const topContributingFactor =
      r.temperature >= 79
        ? 'Spindle Thermal Drift (+ΔT)'
        : r.toolWear >= 165
        ? 'Cumulative Tool Flank Wear'
        : r.torque >= 45
        ? 'Axis Load Torque Spike'
        : 'Nominal Operating Envelope';

    return {
      id: `PRED-${2400 - i}`,
      machineId: r.machineId,
      timestamp: r.timestamp,
      modelVersion: 'XGBoost-AI4I-v2.4',
      failureProbability: r.failureProbability,
      predictedClass,
      failureMode: r.predictedFailureType,
      confidence: Number((0.91 + (i % 7) * 0.01).toFixed(2)),
      topContributingFactor,
    };
  });
}
