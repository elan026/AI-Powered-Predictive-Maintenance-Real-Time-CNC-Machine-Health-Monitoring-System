import { useMemo, useState } from 'react';
import { ArrowUpDown, LayoutGrid, List, Search } from 'lucide-react';
import type { Machine, MachineStatus } from '@/types';
import { MachineCard } from '@/components/machines/MachineCard';
import { cn, getProbabilityColor, getStatusColor } from '@/lib/utils';

interface MachinesProps {
  machines: Machine[];
  onViewMachine: (machineId: string) => void;
}

type SortField = 'id' | 'healthScore' | 'failureProbability' | 'temperature' | 'toolWear';

export function Machines({ machines, onViewMachine }: MachinesProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MachineStatus>('ALL');
  const [sortField, setSortField] = useState<SortField>('id');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return machines
      .filter((m) => {
        if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
        if (!q) return true;
        return (
          m.id.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.modelType.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const valA = a[sortField];
        const valB = b[sortField];
        if (typeof valA === 'string' && typeof valB === 'string') {
          return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortAsc
          ? Number(valA) - Number(valB)
          : Number(valB) - Number(valA);
      });
  }, [machines, search, statusFilter, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(field === 'id');
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-borderSubtle bg-surface p-3.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search machine ID, name, bay..."
              className="w-full rounded-lg border border-borderSubtle bg-canvas pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#A3E635]/50 focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center rounded-lg border border-borderSubtle bg-canvas p-0.5">
            {(['ALL', 'Healthy', 'At Risk', 'Critical'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  statusFilter === status
                    ? 'bg-elevated text-[#A3E635]'
                    : 'text-slate-400 hover:text-slate-200'
                )}
              >
                {status === 'ALL' ? 'All Status' : status}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value as SortField)}
            aria-label="Sort machines by"
            className="rounded-lg border border-borderSubtle bg-canvas px-2.5 py-1.5 text-xs text-slate-200 focus:border-[#A3E635]/50 focus:outline-none"
          >
            <option value="id">Sort: Machine ID</option>
            <option value="healthScore">Sort: Health Score</option>
            <option value="failureProbability">Sort: Failure Prob.</option>
            <option value="temperature">Sort: Temperature</option>
            <option value="toolWear">Sort: Tool Wear</option>
          </select>

          <button
            type="button"
            onClick={() => setSortAsc((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
            title="Toggle sort direction"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortAsc ? 'Asc' : 'Desc'}
          </button>

          <div className="inline-flex items-center rounded-lg border border-borderSubtle bg-canvas p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'rounded p-1.5 transition-colors',
                viewMode === 'grid'
                  ? 'bg-elevated text-[#A3E635]'
                  : 'text-slate-400 hover:text-slate-200'
              )}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={cn(
                'rounded p-1.5 transition-colors',
                viewMode === 'table'
                  ? 'bg-elevated text-[#A3E635]'
                  : 'text-slate-400 hover:text-slate-200'
              )}
              aria-label="Table view"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-borderSubtle bg-surface p-12 text-center">
          <p className="text-sm font-medium text-slate-200">
            No matching CNC machines found
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Try clearing your search query or switching the status filter.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {filtered.map((m) => (
            <MachineCard
              key={m.id}
              machine={m}
              onViewDetails={onViewMachine}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-borderSubtle bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-borderSubtle bg-elevated/60 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('id')}
                      className="hover:text-slate-100"
                    >
                      Machine
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('healthScore')}
                      className="hover:text-slate-100"
                    >
                      Health
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('failureProbability')}
                      className="hover:text-slate-100"
                    >
                      Failure Prob
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">Temp</th>
                  <th className="px-4 py-3 font-medium">RPM</th>
                  <th className="px-4 py-3 font-medium">Torque</th>
                  <th className="px-4 py-3 font-medium">Tool Wear</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle">
                {filtered.map((m) => {
                  const st = getStatusColor(m.status);
                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono font-semibold text-sky-400">
                          {m.id}
                        </div>
                        <div className="text-slate-200 font-medium">{m.name}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                            st.badge
                          )}
                        >
                          <span className={cn('h-1.5 w-1.5 rounded-full', st.dot)} />
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold">
                        <span className={st.text}>{m.healthScore}%</span>
                      </td>
                      <td
                        className={cn(
                          'px-4 py-3 tabular-nums font-semibold',
                          getProbabilityColor(m.failureProbability)
                        )}
                      >
                        {m.failureProbability}%
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-200">
                        {m.temperature.toFixed(1)}°C
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-200">
                        {m.rpm}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-200">
                        {m.torque.toFixed(1)} Nm
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-200">
                        {m.toolWear} min
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onViewMachine(m.id)}
                          className="rounded-md border border-borderSubtle bg-elevated px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-[#A3E635]/40 hover:text-[#A3E635]"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
