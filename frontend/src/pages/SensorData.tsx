import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Filter } from 'lucide-react';
import type { SensorReading } from '@/types';
import { cn, formatFullDateTime, getProbabilityColor } from '@/lib/utils';

interface SensorDataProps {
  readings: SensorReading[];
  onExportSuccess: (count: number) => void;
  onSelectMachine: (machineId: string) => void;
}

const PAGE_SIZE = 25;

export function SensorData({
  readings,
  onExportSuccess,
  onSelectMachine,
}: SensorDataProps) {
  const [machineFilter, setMachineFilter] = useState<string>('ALL');
  const [minProbFilter, setMinProbFilter] = useState<number>(0);
  const [page, setPage] = useState<number>(1);

  const filteredDescending = useMemo(() => {
    const arr = readings.filter((r) => {
      if (machineFilter !== 'ALL' && r.machineId !== machineFilter) return false;
      if (r.failureProbability < minProbFilter) return false;
      return true;
    });
    return [...arr].reverse();
  }, [readings, machineFilter, minProbFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredDescending.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredDescending.slice(start, start + PAGE_SIZE);
  }, [filteredDescending, safePage]);

  const handleExportCsv = () => {
    const headers = [
      'Machine ID',
      'Timestamp',
      'Process Temp (C)',
      'Air Temp (C)',
      'RPM',
      'Torque (Nm)',
      'Tool Wear (min)',
      'Failure Probability (%)',
      'Health Score',
      'Failure Mode',
    ];
    const rowsToExport = filteredDescending.slice(0, 5000);
    const csvLines = [
      headers.join(','),
      ...rowsToExport.map((r) =>
        [
          r.machineId,
          r.timestamp,
          r.temperature.toFixed(1),
          r.airTemperature.toFixed(1),
          r.rpm,
          r.torque.toFixed(1),
          r.toolWear,
          r.failureProbability,
          r.healthScore,
          r.predictedFailureType,
        ].join(',')
      ),
    ];

    const blob = new Blob([csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `machinepulse-sensor-data-${machineFilter.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onExportSuccess(rowsToExport.length);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 card-industrial p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Filter className="h-3.5 w-3.5" />
            <span>Filter:</span>
          </div>

          <select
            value={machineFilter}
            onChange={(e) => {
              setMachineFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter sensor logs by machine"
            className="rounded-lg border border-borderSubtle bg-elevated px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0D7A78] focus:outline-none"
          >
            <option value="ALL">All Machines (6)</option>
            <option value="CNC-001">CNC-001</option>
            <option value="CNC-002">CNC-002</option>
            <option value="CNC-003">CNC-003</option>
            <option value="CNC-004">CNC-004</option>
            <option value="CNC-005">CNC-005</option>
            <option value="CNC-006">CNC-006</option>
          </select>

          <select
            value={minProbFilter}
            onChange={(e) => {
              setMinProbFilter(Number(e.target.value));
              setPage(1);
            }}
            aria-label="Filter by minimum failure probability"
            className="rounded-lg border border-borderSubtle bg-elevated px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0D7A78] focus:outline-none"
          >
            <option value={0}>All Risk Levels</option>
            <option value={31}>Medium+ Risk (≥31%)</option>
            <option value={61}>High+ Risk (≥61%)</option>
          </select>

          <span className="text-xs text-slate-500 tabular-nums">
            {filteredDescending.length.toLocaleString()} records
          </span>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0D7A78] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B6664] transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <div className="card-industrial overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-borderSubtle bg-elevated text-[11px] uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Machine</th>
                <th className="px-4 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Temperature</th>
                <th className="px-4 py-3 font-semibold">RPM</th>
                <th className="px-4 py-3 font-semibold">Torque</th>
                <th className="px-4 py-3 font-semibold">Tool Wear</th>
                <th className="px-4 py-3 font-semibold">Failure Prob</th>
                <th className="px-4 py-3 font-semibold">Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle">
              {pageRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectMachine(row.machineId)}
                      className="font-mono font-semibold text-[#0D7A78] hover:underline"
                    >
                      {row.machineId}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                    {formatFullDateTime(row.timestamp)}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-800">
                    {row.temperature.toFixed(1)}°C
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-800">
                    {row.rpm}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-800">
                    {row.torque.toFixed(1)} Nm
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-800">
                    {row.toolWear} min
                  </td>
                  <td
                    className={cn(
                      'px-4 py-2.5 tabular-nums font-bold',
                      getProbabilityColor(row.failureProbability)
                    )}
                  >
                    {row.failureProbability}%
                  </td>
                  <td className="px-4 py-2.5">
                    {row.predictedFailureType === 'None' ? (
                      <span className="text-slate-400">None</span>
                    ) : (
                      <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                        {row.predictedFailureType}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-borderSubtle px-4 py-3 text-xs text-slate-600">
          <span className="tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 rounded-md border border-borderSubtle bg-surface px-2.5 py-1 text-slate-700 hover:border-[#0D7A78] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 rounded-md border border-borderSubtle bg-surface px-2.5 py-1 text-slate-700 hover:border-[#0D7A78] disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
