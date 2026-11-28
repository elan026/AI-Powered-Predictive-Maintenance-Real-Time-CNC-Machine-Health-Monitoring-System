import { useEffect, useState } from 'react';
import { Database, RotateCcw, Save, Server, Sliders } from 'lucide-react';
import type { DashboardSettings, SimulationSpeed } from '@/types';
import { DEFAULT_SETTINGS } from '@/data/mockData';
import { machinePulseApi } from '@/services/api';
import { cn } from '@/lib/utils';

interface SettingsProps {
  settings: DashboardSettings;
  onSave: (next: DashboardSettings) => void;
}

export function Settings({ settings, onSave }: SettingsProps) {
  const [draft, setDraft] = useState<DashboardSettings>(settings);

  useEffect(() => {
    setDraft((prev) => ({ ...prev, theme: settings.theme }));
  }, [settings.theme]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_SETTINGS);
    onSave(DEFAULT_SETTINGS);
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-4xl">
      <div className="card-industrial p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <Sliders className="h-4 w-4 text-[#0D7A78]" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Simulation & Telemetry Interval
            </h2>
            <p className="text-xs text-slate-500">
              Control simulated AI4I hourly tick frequency and dashboard polling
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Simulation Speed
            </label>
            <select
              value={draft.simulationSpeed}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  simulationSpeed: e.target.value as SimulationSpeed,
                })
              }
              className="w-full rounded-lg border border-borderSubtle bg-elevated px-3 py-2 text-xs text-slate-800 focus:border-[#0D7A78] focus:outline-none"
            >
              <option value="realtime">Real-time (1 hour per real hour)</option>
              <option value="demo">Demo mode (1 hour every 30 seconds)</option>
              <option value="fast">Fast mode (1 hour every 5 seconds)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Auto-Refresh Interval
            </label>
            <select
              value={draft.autoRefreshInterval}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  autoRefreshInterval: Number(e.target.value),
                })
              }
              className="w-full rounded-lg border border-borderSubtle bg-elevated px-3 py-2 text-xs text-slate-800 focus:border-[#0D7A78] focus:outline-none"
            >
              <option value={15}>Every 15 seconds</option>
              <option value={30}>Every 30 seconds</option>
              <option value={60}>Every 60 seconds</option>
              <option value={0}>Manual refresh only</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card-industrial p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Predictive Alert Thresholds
          </h2>
          <p className="text-xs text-slate-500">
            Configure trigger levels for automated WARNING and CRITICAL alerts
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: 'Temp Warning (°C)', key: 'tempWarning' },
            { label: 'Temp Critical (°C)', key: 'tempCritical' },
            { label: 'Tool Wear Warning (min)', key: 'wearWarning' },
            { label: 'Tool Wear Critical (min)', key: 'wearCritical' },
            { label: 'Failure Prob Warning (%)', key: 'probWarning' },
            { label: 'Failure Prob Critical (%)', key: 'probCritical' },
          ].map((field) => (
            <div key={field.key}>
              <label className="block text-xs text-slate-600 mb-1">
                {field.label}
              </label>
              <input
                type="number"
                value={
                  draft.thresholds[
                    field.key as keyof typeof draft.thresholds
                  ]
                }
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    thresholds: {
                      ...draft.thresholds,
                      [field.key]: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-borderSubtle bg-elevated px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-[#0D7A78] focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card-industrial p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Appearance Theme
          </h2>
          <p className="text-xs text-slate-500">
            Switch between clean Light industrial mode and Dark mode
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {(
              [
                { id: 'light', label: 'Light Mode' },
                { id: 'dark', label: 'Dark Mode' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDraft({ ...draft, theme: opt.id })}
                className={cn(
                  'rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                  draft.theme === opt.id
                    ? 'border-[#0D7A78] bg-[#0D7A78] text-white'
                    : 'border-borderSubtle bg-elevated text-slate-700 hover:border-[#0D7A78]/40'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card-industrial p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-[#0D7A78]" />
            <h2 className="text-sm font-bold text-slate-900">
              Django REST API & Database
            </h2>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-borderSubtle bg-elevated px-3 py-2">
              <span className="text-slate-600">VITE_API_BASE_URL</span>
              <span className="font-mono text-[#0D7A78]">
                {machinePulseApi.apiBaseUrl}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-borderSubtle bg-elevated px-3 py-2">
              <span className="text-slate-600 flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5" />
                Data Source Mode
              </span>
              <span className="rounded bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-semibold text-[#0D7A78]">
                {machinePulseApi.isMockMode
                  ? 'Demo Simulation (AI4I Mock)'
                  : 'Live PostgreSQL / Django API'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-elevated transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D7A78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B6664] transition-colors"
        >
          <Save className="h-3.5 w-3.5" />
          Save Configuration
        </button>
      </div>
    </form>
  );
}
