import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Play,
  RotateCcw,
  Server,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  Machine,
  TemperatureUnit,
  ToastMessage,
  WhatIfInput,
  WhatIfResult,
  WhatIfScenarioRecord,
} from '@/types';
import { computeHealthAndProbability } from '@/data/mockData';
import { machinePulseApi } from '@/services/api';
import { cn, getProbabilityColor } from '@/lib/utils';

interface WhatIfSimulatorProps {
  machines: Machine[];
  onToast: (
    title: string,
    description?: string,
    variant?: ToastMessage['variant']
  ) => void;
}

const DEFAULT_INPUT: WhatIfInput = {
  productType: 'M',
  unit: 'celsius',
  airTemperature: 25.0,
  processTemperature: 35.5,
  rotationalSpeed: 1550,
  torque: 42.8,
  toolWear: 90,
};

const SCENARIO_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  input: Omit<WhatIfInput, 'unit'>;
}> = [
  {
    id: 'nominal',
    label: 'Nominal Healthy',
    description: 'Standard AI4I baseline within safe envelope',
    input: {
      productType: 'M',
      airTemperature: 25.0,
      processTemperature: 35.5,
      rotationalSpeed: 1550,
      torque: 32.0,
      toolWear: 60,
    },
  },
  {
    id: 'hdf',
    label: 'Thermal Drift (HDF)',
    description: 'Elevated spindle heat & low cooling differential',
    input: {
      productType: 'L',
      airTemperature: 28.5,
      processTemperature: 83.0,
      rotationalSpeed: 1340,
      torque: 49.5,
      toolWear: 145,
    },
  },
  {
    id: 'twf',
    label: 'Severe Tool Wear (TWF)',
    description: 'Cutting edge approaching 240-min failure limit',
    input: {
      productType: 'H',
      airTemperature: 25.2,
      processTemperature: 67.0,
      rotationalSpeed: 1620,
      torque: 41.0,
      toolWear: 228,
    },
  },
  {
    id: 'osf',
    label: 'Overstrain Load (OSF)',
    description: 'High axis torque combined with advanced wear',
    input: {
      productType: 'L',
      airTemperature: 26.0,
      processTemperature: 76.5,
      rotationalSpeed: 1410,
      torque: 62.0,
      toolWear: 205,
    },
  },
];

function convertTemp(value: number, from: TemperatureUnit, to: TemperatureUnit): number {
  if (from === to) return value;
  return to === 'kelvin'
    ? Number((value + 273.15).toFixed(2))
    : Number((value - 273.15).toFixed(2));
}

export function WhatIfSimulator({ machines, onToast }: WhatIfSimulatorProps) {
  const [input, setInput] = useState<WhatIfInput>(DEFAULT_INPUT);
  const [inferenceMode, setInferenceMode] = useState<'auto' | 'live' | 'local'>(
    machinePulseApi.isMockMode ? 'auto' : 'live'
  );
  const [autoRun, setAutoRun] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<WhatIfResult | null>(null);
  const [history, setHistory] = useState<WhatIfScenarioRecord[]>([]);
  const [sweepParam, setSweepParam] = useState<'toolWear' | 'torque' | 'processTemperature'>(
    'toolWear'
  );
  const [selectedPresetLabel, setSelectedPresetLabel] = useState<string>('Custom / Baseline');

  const executeInference = useCallback(
    async (
      targetInput: WhatIfInput,
      recordLabel?: string,
      notifyOnError = true
    ) => {
      setIsRunning(true);
      setApiError(null);
      try {
        const res = await machinePulseApi.runWhatIfInference(
          targetInput,
          inferenceMode
        );
        setResult(res);

        if (recordLabel) {
          const entry: WhatIfScenarioRecord = {
            id: `WIF-${Date.now().toString().slice(-5)}`,
            label: recordLabel,
            timestamp: new Date().toISOString(),
            input: { ...targetInput },
            result: res,
          };
          setHistory((prev) => [entry, ...prev].slice(0, 8));
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to reach Django inference endpoint.';
        setApiError(
          `${msg} — Start the Django server at ${machinePulseApi.apiBaseUrl} or switch to Local Simulator.`
        );
        if (notifyOnError) {
          onToast('Inference request failed', msg, 'error');
        }
      } finally {
        setIsRunning(false);
      }
    },
    [inferenceMode, onToast]
  );

  // Run initial / auto inference with debounce
  useEffect(() => {
    if (!autoRun && result !== null) return;
    const timer = window.setTimeout(() => {
      void executeInference(input, undefined, false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [input, autoRun, executeInference]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUnitToggle = (nextUnit: TemperatureUnit) => {
    if (nextUnit === input.unit) return;
    setInput((prev) => ({
      ...prev,
      unit: nextUnit,
      airTemperature: convertTemp(prev.airTemperature, prev.unit, nextUnit),
      processTemperature: convertTemp(prev.processTemperature, prev.unit, nextUnit),
    }));
  };

  const handleLoadMachine = (machineId: string) => {
    const machine = machines.find((m) => m.id === machineId);
    if (!machine) return;
    const next: WhatIfInput = {
      productType: machine.ai4iProductType,
      unit: input.unit,
      airTemperature:
        input.unit === 'kelvin'
          ? Number((machine.airTemperature + 273.15).toFixed(2))
          : machine.airTemperature,
      processTemperature:
        input.unit === 'kelvin'
          ? Number((machine.temperature + 273.15).toFixed(2))
          : machine.temperature,
      rotationalSpeed: machine.rpm,
      torque: machine.torque,
      toolWear: machine.toolWear,
    };
    setInput(next);
    setSelectedPresetLabel(`${machine.id} Snapshot`);
    onToast('Baseline loaded', `Loaded live conditions from ${machine.name}.`, 'info');
  };

  const handleApplyPreset = (preset: (typeof SCENARIO_PRESETS)[number]) => {
    const next: WhatIfInput = {
      ...preset.input,
      unit: input.unit,
      airTemperature:
        input.unit === 'kelvin'
          ? Number((preset.input.airTemperature + 273.15).toFixed(2))
          : preset.input.airTemperature,
      processTemperature:
        input.unit === 'kelvin'
          ? Number((preset.input.processTemperature + 273.15).toFixed(2))
          : preset.input.processTemperature,
    };
    setInput(next);
    setSelectedPresetLabel(preset.label);
  };

  const handleManualRun = (e: React.FormEvent) => {
    e.preventDefault();
    void executeInference(input, selectedPresetLabel || 'Manual Test', true);
  };

  const handleNumericChange = (
    field: keyof Omit<WhatIfInput, 'productType' | 'unit'>,
    raw: string
  ) => {
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    setSelectedPresetLabel('Custom Manual Input');
    setInput((prev) => ({ ...prev, [field]: parsed }));
  };

  const airMin = input.unit === 'kelvin' ? 290 : 17;
  const airMax = input.unit === 'kelvin' ? 320 : 47;
  const procMin = input.unit === 'kelvin' ? 305 : 32;
  const procMax = input.unit === 'kelvin' ? 375 : 102;
  const tempSymbol = input.unit === 'kelvin' ? 'K' : '°C';

  // Local sensitivity curve showing how risk varies around the current input
  const sensitivityData = useMemo(() => {
    const processTempC =
      input.unit === 'kelvin'
        ? input.processTemperature - 273.15
        : input.processTemperature;

    if (sweepParam === 'toolWear') {
      const points = [0, 40, 80, 120, 160, 200, 240];
      return points.map((wear) => {
        const { failureProbability } = computeHealthAndProbability(
          processTempC,
          input.rotationalSpeed,
          input.torque,
          wear
        );
        return { x: `${wear}m`, risk: failureProbability };
      });
    }

    if (sweepParam === 'torque') {
      const points = [15, 25, 35, 45, 55, 65, 75];
      return points.map((tq) => {
        const { failureProbability } = computeHealthAndProbability(
          processTempC,
          input.rotationalSpeed,
          tq,
          input.toolWear
        );
        return { x: `${tq}Nm`, risk: failureProbability };
      });
    }

    const tempPointsC = [40, 50, 60, 70, 80, 90, 95];
    return tempPointsC.map((tc) => {
      const { failureProbability } = computeHealthAndProbability(
        tc,
        input.rotationalSpeed,
        input.torque,
        input.toolWear
      );
      const label =
        input.unit === 'kelvin' ? `${Math.round(tc + 273.15)}K` : `${tc}°C`;
      return { x: label, risk: failureProbability };
    });
  }, [input, sweepParam]);

  const sourceLabel =
    result?.inferenceSource === 'joblib_model'
      ? 'Model File (best_model.joblib)'
      : result?.inferenceSource === 'heuristic_fallback'
      ? 'Backend Fallback (joblib missing)'
      : 'Local Browser Simulator';

  const sourceBadgeClass =
    result?.inferenceSource === 'joblib_model'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-400'
      : result?.inferenceSource === 'heuristic_fallback'
      ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-400'
      : 'bg-teal-50 border-teal-200 text-[#0D7A78] dark:bg-teal-500/15 dark:border-teal-500/30 dark:text-teal-300';

  const isAlert = result?.prediction === 1;

  return (
    <div className="space-y-5">
      {/* Top Banner: Baseline Machine Loader & Inference Mode */}
      <div className="card-industrial p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D7A78]/10 text-[#0D7A78]">
            <FlaskConical className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                What-If Operating Condition &amp; Model Inference Simulator
              </h2>
              {result && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                    sourceBadgeClass
                  )}
                >
                  <Server className="h-3 w-3" />
                  {sourceLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter manual AI4I operating parameters to test failure risk against{' '}
              <code className="font-mono text-[#0D7A78]">best_model.joblib</code>{' '}
              (or local fallback) without modifying fleet telemetry.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Load baseline from CNC machine"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) handleLoadMachine(e.target.value);
              e.target.value = '';
            }}
            className="rounded-lg border border-borderSubtle bg-elevated px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#0D7A78] focus:outline-none"
          >
            <option value="" disabled>
              Load from CNC unit...
            </option>
            {machines.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.operationalStatus})
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-borderSubtle bg-elevated p-0.5 text-xs">
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'live', label: 'Live Model API' },
                { id: 'local', label: 'Local Sim' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setInferenceMode(opt.id)}
                className={cn(
                  'rounded-md px-2.5 py-1 font-semibold transition-colors',
                  inferenceMode === opt.id
                    ? 'bg-[#0D7A78] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {apiError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => setInferenceMode('local')}
            className="shrink-0 rounded-md border border-red-300 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-white dark:bg-transparent dark:text-red-200"
          >
            Use Local Sim
          </button>
        </div>
      )}

      {/* Main Split: Left Manual Inputs + Right Model Inference Output */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Operating Conditions Form */}
        <form
          onSubmit={handleManualRun}
          className="xl:col-span-6 card-industrial p-5 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#0D7A78]" />
              <h3 className="text-sm font-bold text-slate-900">
                Manual Operating Conditions
              </h3>
            </div>

            {/* Celsius / Kelvin Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">Temp Unit:</span>
              <div className="inline-flex rounded-lg border border-borderSubtle bg-elevated p-0.5 text-xs">
                {(['celsius', 'kelvin'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitToggle(u)}
                    className={cn(
                      'rounded-md px-2.5 py-1 font-semibold transition-colors',
                      input.unit === u
                        ? 'bg-[#0D7A78] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {u === 'celsius' ? '°C (Celsius)' : 'K (Kelvin)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Scenario Presets */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Quick Fault &amp; Operating Presets
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SCENARIO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  title={preset.description}
                  className={cn(
                    'rounded-lg border px-2.5 py-2 text-left transition-colors',
                    selectedPresetLabel === preset.label
                      ? 'border-[#0D7A78] bg-teal-50/70 dark:bg-teal-500/15'
                      : 'border-borderSubtle bg-elevated hover:border-[#0D7A78]/50'
                  )}
                >
                  <p className="text-[11px] font-bold text-slate-900 truncate">
                    {preset.label}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* AI4I Product Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              AI4I Product Quality Variant (Type)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { code: 'L', name: 'Low (L)', desc: '50% fleet share' },
                  { code: 'M', name: 'Medium (M)', desc: '30% fleet share' },
                  { code: 'H', name: 'High (H)', desc: '20% fleet share' },
                ] as const
              ).map((t) => (
                <button
                  key={t.code}
                  type="button"
                  onClick={() => {
                    setSelectedPresetLabel('Custom Manual Input');
                    setInput((prev) => ({ ...prev, productType: t.code }));
                  }}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-left transition-colors',
                    input.productType === t.code
                      ? 'border-[#0D7A78] bg-[#0D7A78] text-white'
                      : 'border-borderSubtle bg-elevated text-slate-700 hover:border-[#0D7A78]/40'
                  )}
                >
                  <p className="text-xs font-bold">{t.name}</p>
                  <p
                    className={cn(
                      'text-[10px]',
                      input.productType === t.code
                        ? 'text-teal-100'
                        : 'text-slate-500'
                    )}
                  >
                    {t.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* 5 Continuous Sensor Controls (Number Input + Slider) */}
          <div className="space-y-4">
            {/* Air Temperature */}
            <div className="rounded-lg border border-borderSubtle bg-elevated p-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-slate-800">
                  Air Temperature ({tempSymbol})
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.1"
                    value={input.airTemperature}
                    onChange={(e) =>
                      handleNumericChange('airTemperature', e.target.value)
                    }
                    className="w-24 rounded-md border border-borderSubtle bg-surface px-2.5 py-1 text-right text-xs font-semibold text-slate-900 tabular-nums focus:border-[#0D7A78] focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 w-6">
                    {tempSymbol}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={airMin}
                max={airMax}
                step="0.1"
                value={Math.min(airMax, Math.max(airMin, input.airTemperature))}
                onChange={(e) =>
                  handleNumericChange('airTemperature', e.target.value)
                }
                className="w-full accent-[#0D7A78]"
              />
            </div>

            {/* Process Temperature */}
            <div className="rounded-lg border border-borderSubtle bg-elevated p-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-slate-800">
                  Process / Spindle Temperature ({tempSymbol})
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.1"
                    value={input.processTemperature}
                    onChange={(e) =>
                      handleNumericChange('processTemperature', e.target.value)
                    }
                    className="w-24 rounded-md border border-borderSubtle bg-surface px-2.5 py-1 text-right text-xs font-semibold text-slate-900 tabular-nums focus:border-[#0D7A78] focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 w-6">
                    {tempSymbol}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={procMin}
                max={procMax}
                step="0.1"
                value={Math.min(procMax, Math.max(procMin, input.processTemperature))}
                onChange={(e) =>
                  handleNumericChange('processTemperature', e.target.value)
                }
                className="w-full accent-[#0D7A78]"
              />
            </div>

            {/* Rotational Speed */}
            <div className="rounded-lg border border-borderSubtle bg-elevated p-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-slate-800">
                  Rotational Speed (RPM)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="10"
                    min={0}
                    value={input.rotationalSpeed}
                    onChange={(e) =>
                      handleNumericChange('rotationalSpeed', e.target.value)
                    }
                    className="w-24 rounded-md border border-borderSubtle bg-surface px-2.5 py-1 text-right text-xs font-semibold text-slate-900 tabular-nums focus:border-[#0D7A78] focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 w-6">rpm</span>
                </div>
              </div>
              <input
                type="range"
                min={1000}
                max={3000}
                step="10"
                value={Math.min(3000, Math.max(1000, input.rotationalSpeed))}
                onChange={(e) =>
                  handleNumericChange('rotationalSpeed', e.target.value)
                }
                className="w-full accent-[#0D7A78]"
              />
            </div>

            {/* Torque */}
            <div className="rounded-lg border border-borderSubtle bg-elevated p-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-slate-800">
                  Axis Torque (Nm)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={input.torque}
                    onChange={(e) =>
                      handleNumericChange('torque', e.target.value)
                    }
                    className="w-24 rounded-md border border-borderSubtle bg-surface px-2.5 py-1 text-right text-xs font-semibold text-slate-900 tabular-nums focus:border-[#0D7A78] focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 w-6">Nm</span>
                </div>
              </div>
              <input
                type="range"
                min={5}
                max={80}
                step="0.5"
                value={Math.min(80, Math.max(5, input.torque))}
                onChange={(e) => handleNumericChange('torque', e.target.value)}
                className="w-full accent-[#0D7A78]"
              />
            </div>

            {/* Tool Wear */}
            <div className="rounded-lg border border-borderSubtle bg-elevated p-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-slate-800">
                  Cumulative Tool Wear (min)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="1"
                    min={0}
                    value={input.toolWear}
                    onChange={(e) =>
                      handleNumericChange('toolWear', e.target.value)
                    }
                    className="w-24 rounded-md border border-borderSubtle bg-surface px-2.5 py-1 text-right text-xs font-semibold text-slate-900 tabular-nums focus:border-[#0D7A78] focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 w-6">min</span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={260}
                step="1"
                value={Math.min(260, Math.max(0, input.toolWear))}
                onChange={(e) => handleNumericChange('toolWear', e.target.value)}
                className="w-full accent-[#0D7A78]"
              />
            </div>
          </div>

          {/* Actions Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-borderSubtle">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRun}
                onChange={(e) => setAutoRun(e.target.checked)}
                className="rounded border-slate-300 text-[#0D7A78] focus:ring-[#0D7A78]"
              />
              Auto-run on slider/input change
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setInput({ ...DEFAULT_INPUT, unit: input.unit });
                  setSelectedPresetLabel('Reset Baseline');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-elevated transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>

              <button
                type="submit"
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D7A78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B6664] transition-colors disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                {isRunning ? 'Running...' : 'Run & Save Comparison'}
              </button>
            </div>
          </div>
        </form>

        {/* Right: Inference Results + Diagnostics + Sensitivity Chart */}
        <div className="xl:col-span-6 space-y-5">
          {/* Primary Prediction Result Card */}
          <div
            className={cn(
              'card-industrial p-5 border-l-4',
              isAlert ? 'border-l-red-600' : 'border-l-emerald-600'
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'flex h-11 w-11 items-center justify-center rounded-xl',
                    isAlert
                      ? 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400'
                      : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                  )}
                >
                  {isAlert ? (
                    <AlertTriangle className="h-6 w-6" />
                  ) : (
                    <CheckCircle2 className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Model Inference Verdict
                  </p>
                  <h3
                    className={cn(
                      'text-xl font-bold',
                      isAlert
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    )}
                  >
                    {result ? result.status : 'Waiting for input...'}
                  </h3>
                </div>
              </div>

              {result && (
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">
                    Alert Threshold
                  </span>
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {result.thresholdPct}% (score ≥ {result.threshold.toFixed(2)})
                  </span>
                </div>
              )}
            </div>

            {result && (
              <>
                {/* 4 KPI Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
                  <div className="rounded-lg border border-borderSubtle bg-elevated p-3">
                    <p className="text-[11px] text-slate-500">Failure Prob.</p>
                    <p
                      className={cn(
                        'text-xl font-bold tabular-nums mt-0.5',
                        getProbabilityColor(result.failureProbability)
                      )}
                    >
                      {result.failureProbability.toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-borderSubtle bg-elevated p-3">
                    <p className="text-[11px] text-slate-500">Health Score</p>
                    <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                      {result.healthScore}/100
                    </p>
                  </div>
                  <div className="rounded-lg border border-borderSubtle bg-elevated p-3">
                    <p className="text-[11px] text-slate-500">Risk Level</p>
                    <p className="text-sm font-bold text-slate-900 mt-1.5">
                      {result.riskLevel}
                    </p>
                  </div>
                  <div className="rounded-lg border border-borderSubtle bg-elevated p-3">
                    <p className="text-[11px] text-slate-500">Failure Mode</p>
                    <p className="text-sm font-bold font-mono text-[#0D7A78] mt-1.5">
                      {result.failureMode}
                    </p>
                  </div>
                </div>

                {/* Probability Gauge vs Model Threshold */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                    <span>Model Score: {result.rawScore.toFixed(4)}</span>
                    <span>Threshold Marker: {result.thresholdPct}%</span>
                  </div>
                  <div className="relative h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        result.failureProbability >= result.thresholdPct
                          ? 'bg-red-600'
                          : 'bg-[#0D7A78]'
                      )}
                      style={{
                        width: `${Math.min(100, Math.max(2, result.failureProbability))}%`,
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white"
                      style={{ left: `${result.thresholdPct}%` }}
                      title={`Threshold: ${result.thresholdPct}%`}
                    />
                  </div>
                </div>

                {/* Physical Diagnostics + Exact Kelvin Model Feature Vector */}
                <div className="mt-4 pt-4 border-t border-borderSubtle grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-[#0D7A78]" />
                      Physical Stress Diagnostics
                    </p>
                    <div className="flex justify-between text-slate-600">
                      <span>Thermal Diff (ΔT)</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {result.diagnostics.temperatureDeltaK} K
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Mechanical Power</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {result.diagnostics.powerWatts.toLocaleString()} W
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Overstrain (Tq × Wear)</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {result.diagnostics.overstrainIndex.toLocaleString()} Nm·min
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Cpu className="h-3.5 w-3.5 text-[#0D7A78]" />
                      Model Feature Vector (Kelvin)
                    </p>
                    <div className="rounded-lg border border-borderSubtle bg-elevated p-2 font-mono text-[10.5px] text-slate-700 space-y-0.5">
                      <div>
                        Type: {result.inputKelvin.Type} · Air:{' '}
                        {result.inputKelvin['Air temperature [K]']} K
                      </div>
                      <div>
                        Proc: {result.inputKelvin['Process temperature [K]']} K · RPM:{' '}
                        {result.inputKelvin['Rotational speed [rpm]']}
                      </div>
                      <div>
                        Torque: {result.inputKelvin['Torque [Nm]']} Nm · Wear:{' '}
                        {result.inputKelvin['Tool wear [min]']} min
                      </div>
                    </div>
                  </div>
                </div>

                {result.modelNote && (
                  <p className="mt-3 text-[11px] text-slate-500">
                    {result.modelNote}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Sensitivity Sweep Chart */}
          <div className="card-industrial p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Parameter Sensitivity Curve
                </h3>
                <p className="text-xs text-slate-500">
                  Failure risk response when varying one parameter around current input
                </p>
              </div>
              <select
                aria-label="Select sensitivity sweep parameter"
                value={sweepParam}
                onChange={(e) =>
                  setSweepParam(
                    e.target.value as 'toolWear' | 'torque' | 'processTemperature'
                  )
                }
                className="rounded-lg border border-borderSubtle bg-elevated px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#0D7A78] focus:outline-none"
              >
                <option value="toolWear">Vary Tool Wear</option>
                <option value="torque">Vary Torque</option>
                <option value="processTemperature">Vary Process Temp</option>
              </select>
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sensitivityData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.22)"
                  />
                  <XAxis dataKey="x" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip
                    formatter={(val: number) => [`${val}%`, 'Failure Risk']}
                  />
                  <ReferenceLine
                    y={result?.thresholdPct ?? 30}
                    stroke="#DC2626"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Alert 30%',
                      position: 'insideTopRight',
                      fill: '#DC2626',
                      fontSize: 10,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="risk"
                    stroke="#0D7A78"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#0D7A78' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Comparison Table */}
      <div className="card-industrial p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Scenario Comparison Log
            </h3>
            <p className="text-xs text-slate-500">
              Click &ldquo;Run &amp; Save Comparison&rdquo; to snapshot manual test cases and compare model verdicts.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-borderSubtle rounded-lg">
            No saved scenarios yet. Adjust operating values and click{' '}
            <strong>Run &amp; Save Comparison</strong>.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-borderSubtle text-slate-600">
                  <th className="py-2 px-3 font-semibold">Scenario</th>
                  <th className="py-2 px-3 font-semibold">Type</th>
                  <th className="py-2 px-3 font-semibold">Proc Temp</th>
                  <th className="py-2 px-3 font-semibold">RPM</th>
                  <th className="py-2 px-3 font-semibold">Torque</th>
                  <th className="py-2 px-3 font-semibold">Wear</th>
                  <th className="py-2 px-3 font-semibold">Prob.</th>
                  <th className="py-2 px-3 font-semibold">Verdict</th>
                  <th className="py-2 px-3 font-semibold">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle">
                {history.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => {
                      setInput(row.input);
                      setResult(row.result);
                      setSelectedPresetLabel(row.label);
                    }}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {row.label}
                    </td>
                    <td className="py-2.5 px-3 font-mono">{row.input.productType}</td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {row.input.processTemperature}
                      {row.input.unit === 'kelvin' ? ' K' : '°C'}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {row.input.rotationalSpeed}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {row.input.torque} Nm
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {row.input.toolWear} min
                    </td>
                    <td
                      className={cn(
                        'py-2.5 px-3 font-bold tabular-nums',
                        getProbabilityColor(row.result.failureProbability)
                      )}
                    >
                      {row.result.failureProbability.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                          row.result.prediction === 1
                            ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                        )}
                      >
                        {row.result.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                      {row.result.inferenceSource}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
