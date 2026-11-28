import type { SensorReading, TimeRange } from '@/types';
import { formatShortDate } from '@/lib/utils';

export const MACHINE_COLORS: Record<string, string> = {
  'CNC-001': '#A3E635', // Electric lime
  'CNC-002': '#38BDF8', // Cool blue
  'CNC-003': '#EF4444', // Red (at risk)
  'CNC-004': '#A78BFA', // Soft violet
};

export interface PivotedPoint {
  timestamp: string;
  label: string;
  [machineKey: string]: string | number;
}

export function buildMultiMachineSeries(
  readings: SensorReading[],
  metric: 'temperature' | 'failureProbability' | 'rpm' | 'torque' | 'toolWear',
  timeRange: TimeRange
): PivotedPoint[] {
  if (readings.length === 0) return [];

  const latestMs = new Date(readings[readings.length - 1].timestamp).getTime();
  const cutoffHours =
    timeRange === '24H'
      ? 24
      : timeRange === '7D'
      ? 24 * 7
      : timeRange === '30D'
      ? 24 * 30
      : Infinity;

  const cutoffMs =
    cutoffHours === Infinity ? 0 : latestMs - cutoffHours * 3600 * 1000;

  const filtered = readings.filter(
    (r) => new Date(r.timestamp).getTime() >= cutoffMs
  );

  // Group by timestamp
  const byTs = new Map<string, PivotedPoint>();
  for (const r of filtered) {
    let entry = byTs.get(r.timestamp);
    if (!entry) {
      const d = new Date(r.timestamp);
      const label =
        timeRange === '24H'
          ? d.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })
          : timeRange === '7D'
          ? `${formatShortDate(r.timestamp)} ${String(d.getHours()).padStart(2, '0')}h`
          : formatShortDate(r.timestamp);

      entry = { timestamp: r.timestamp, label };
      byTs.set(r.timestamp, entry);
    }
    entry[r.machineId] = r[metric];
  }

  const points = Array.from(byTs.values());

  // Downsample for 7D, 30D, ALL so charts remain crisp and responsive
  const maxPoints = timeRange === '24H' ? 30 : 48;
  if (points.length <= maxPoints) return points;

  const step = Math.ceil(points.length / maxPoints);
  const sampled: PivotedPoint[] = [];
  for (let i = 0; i < points.length; i += step) {
    sampled.push(points[i]);
  }
  const last = points[points.length - 1];
  if (sampled[sampled.length - 1]?.timestamp !== last.timestamp) {
    sampled.push(last);
  }
  return sampled;
}
