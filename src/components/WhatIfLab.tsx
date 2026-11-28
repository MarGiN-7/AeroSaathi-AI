import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { requestSimulationInterpretation } from '../lib/api';
import { TRANSPORT_SPECS } from '../lib/calculators';
import type {
  SimulationInputs,
  SimulationResult,
  TransportMode,
  UserProfile,
  VentilationScheduleMode,
} from '../types/aerosaathi';

interface WhatIfLabProps {
  inputs: SimulationInputs;
  onChangeInputs: (next: SimulationInputs) => void;
  result: SimulationResult;
  profile: UserProfile;
}

export const WhatIfLab: React.FC<WhatIfLabProps> = ({
  inputs,
  onChangeInputs,
  result,
  profile,
}) => {
  const [showMethodology, setShowMethodology] = useState(false);
  const [aiNote, setAiNote] = useState<{
    aiMode: 'gemini-live' | 'rule-based-demo';
    interpretation: string;
  } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const handleInterpret = async () => {
    setLoadingAi(true);
    try {
      const resp = await requestSimulationInterpretation({
        simulation: result,
        profile,
      });
      setAiNote(resp);
    } catch {
      setAiNote({
        aiMode: 'rule-based-demo',
        interpretation:
          'Could not reach AI endpoint; deterministic results above reflect exact WRI India / DEFRA emission factors and concentration × duration exposure proxy.',
      });
    } finally {
      setLoadingAi(false);
    }
  };

  const exposureChartData = [
    {
      metric: 'Outdoor Proxy',
      Baseline: result.baseline.outdoorExposureProxyUgH,
      Alternative: result.alternative.outdoorExposureProxyUgH,
    },
    {
      metric: 'Indoor Modeled',
      Baseline: result.baseline.indoorModeledExposureProxyUgH,
      Alternative: result.alternative.indoorModeledExposureProxyUgH,
    },
    {
      metric: 'Total Daily Proxy',
      Baseline: result.baseline.totalExposureProxyUgH,
      Alternative: result.alternative.totalExposureProxyUgH,
    },
  ];

  const co2ChartData = [
    {
      period: 'Daily (kg)',
      Baseline: result.baseline.dailyTransportCo2Kg,
      Alternative: result.alternative.dailyTransportCo2Kg,
    },
    {
      period: 'Monthly (kg)',
      Baseline: result.baseline.monthlyTransportCo2Kg,
      Alternative: result.alternative.monthlyTransportCo2Kg,
    },
  ];

  const transportOptions = Object.entries(TRANSPORT_SPECS) as Array<
    [TransportMode, (typeof TRANSPORT_SPECS)[TransportMode]]
  >;

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
              <FlaskConical className="h-3.5 w-3.5" />
              Deterministic Simulation Engine + AI Interpretation
            </span>
            <h1 className="font-display mt-2 text-2xl font-bold">
              What-If Impact Lab
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
              Adjust your commute, departure hour, outdoor time, ventilation, filtration, and
              participating household members to compare personal exposure proxy vs. CO₂ emissions
              avoided.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMethodology((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
          >
            <BookOpen className="h-4 w-4 text-emerald-600" />
            Methodology &amp; Assumptions
            {showMethodology ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {showMethodology && (
          <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs text-[var(--text-secondary)] space-y-2">
            <div className="font-semibold text-[var(--text-primary)]">
              Transparent Calculation Basis, Units &amp; Limitations
            </div>
            <ul className="list-disc space-y-1 pl-5">
              {result.assumptions.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Main Simulator Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls Panel */}
        <section className="lg:col-span-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs space-y-4">
          <h2 className="font-display text-base font-bold">Scenario Controls</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="font-semibold">Baseline Commute</span>
              <select
                value={inputs.baselineMode}
                onChange={(e) =>
                  onChangeInputs({ ...inputs, baselineMode: e.target.value as TransportMode })
                }
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
              >
                {transportOptions.map(([key, spec]) => (
                  <option key={key} value={key}>
                    {spec.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                Alternative Routine
              </span>
              <select
                value={inputs.alternativeMode}
                onChange={(e) =>
                  onChangeInputs({ ...inputs, alternativeMode: e.target.value as TransportMode })
                }
                className="mt-1 w-full rounded-xl border border-emerald-500 bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
              >
                {transportOptions.map(([key, spec]) => (
                  <option key={key} value={key}>
                    {spec.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs">
            <div className="flex justify-between font-semibold">
              <span>One-way Travel Distance</span>
              <span className="font-mono-num">{inputs.travelDistanceKm} km</span>
            </div>
            <input
              type="range"
              min={1}
              max={45}
              value={inputs.travelDistanceKm}
              onChange={(e) =>
                onChangeInputs({ ...inputs, travelDistanceKm: Number(e.target.value) })
              }
              className="mt-1.5 w-full accent-emerald-600"
            />
          </label>

          <label className="block text-xs">
            <div className="flex justify-between font-semibold">
              <span>Departure Hour (Forecast PM2.5: {Math.round(result.commuteHourPm25)} µg/m³)</span>
              <span className="font-mono-num">{String(inputs.departureHour).padStart(2, '0')}:00</span>
            </div>
            <input
              type="range"
              min={5}
              max={22}
              value={inputs.departureHour}
              onChange={(e) =>
                onChangeInputs({ ...inputs, departureHour: Number(e.target.value) })
              }
              className="mt-1.5 w-full accent-emerald-600"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <div className="flex justify-between font-semibold">
                <span>Time Outdoors</span>
                <span className="font-mono-num">{inputs.outdoorHours} h/day</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={6}
                step={0.5}
                value={inputs.outdoorHours}
                onChange={(e) =>
                  onChangeInputs({ ...inputs, outdoorHours: Number(e.target.value) })
                }
                className="mt-1.5 w-full accent-emerald-600"
              />
            </label>

            <label className="block text-xs">
              <div className="flex justify-between font-semibold">
                <span>Outdoor Exercise</span>
                <span className="font-mono-num">{inputs.exerciseMinutes} min</span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                step={10}
                value={inputs.exerciseMinutes}
                onChange={(e) =>
                  onChangeInputs({ ...inputs, exerciseMinutes: Number(e.target.value) })
                }
                className="mt-1.5 w-full accent-emerald-600"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="font-semibold">Ventilation Schedule</span>
              <select
                value={inputs.ventilationSchedule}
                onChange={(e) =>
                  onChangeInputs({
                    ...inputs,
                    ventilationSchedule: e.target.value as VentilationScheduleMode,
                  })
                }
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
              >
                <option value="always_open">Windows Open All Day</option>
                <option value="midday_window_only">Midday Clean Window Only</option>
                <option value="closed_sealed">Sealed (Minimal Opening)</option>
              </select>
            </label>

            <label className="block text-xs">
              <div className="flex justify-between font-semibold">
                <span>Participating Members</span>
                <span className="font-mono-num">{inputs.participatingMembers}</span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                value={inputs.participatingMembers}
                onChange={(e) =>
                  onChangeInputs({ ...inputs, participatingMembers: Number(e.target.value) })
                }
                className="mt-2.5 w-full accent-emerald-600"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={inputs.hasHepaPurifier}
                onChange={(e) =>
                  onChangeInputs({ ...inputs, hasHepaPurifier: e.target.checked })
                }
                className="h-4 w-4 accent-emerald-600"
              />
              Enable HEPA H13 Bedroom Filtration
            </label>

            {(inputs.baselineMode === 'carpool' || inputs.alternativeMode === 'carpool') && (
              <label className="flex items-center gap-1.5">
                <span>Carpool riders:</span>
                <input
                  type="number"
                  min={2}
                  max={5}
                  value={inputs.carpoolOccupancy}
                  onChange={(e) =>
                    onChangeInputs({
                      ...inputs,
                      carpoolOccupancy: Math.max(2, Number(e.target.value) || 2),
                    })
                  }
                  className="w-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-1 text-center"
                />
              </label>
            )}
          </div>
        </section>

        {/* Results Panel */}
        <section className="lg:col-span-7 space-y-4">
          {/* 4 Headline Metric Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Exposure Proxy Change
              </div>
              <div
                className={`font-mono-num mt-1 text-2xl font-bold ${
                  result.deltas.exposureChangePct <= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {result.deltas.exposureChangePct > 0 ? '+' : ''}
                {result.deltas.exposureChangePct}%
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {result.deltas.exposureChangeUgH > 0 ? '+' : ''}
                {result.deltas.exposureChangeUgH} µg·h/m³ (proxy)
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                CO₂ Avoided (Monthly)
              </div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {result.deltas.co2AvoidedMonthlyKg} kg
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {result.deltas.co2AvoidedAnnualKg} kg / year
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Indicative Cost Diff
              </div>
              <div className="font-mono-num mt-1 text-2xl font-bold">
                {result.deltas.costDiffMonthlyINR > 0 ? '+' : ''}₹
                {result.deltas.costDiffMonthlyINR}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                per month • {result.deltas.timeDiffMinPerDay >= 0 ? '+' : ''}
                {result.deltas.timeDiffMinPerDay} min/day
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Practicality Rating
              </div>
              <div className="font-mono-num mt-1 text-2xl font-bold">
                {result.deltas.practicalityScore}/100
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {result.deltas.practicalityLabel} feasibility
              </div>
            </div>
          </div>

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="space-y-2">
              {result.warnings.map((w, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Before & After Charts */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="mb-2 text-xs font-bold">
                Concentration-Time Exposure Proxy (µg·h/m³)
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={exposureChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="metric" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Baseline" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Alternative" fill="#059669" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="mb-2 text-xs font-bold">
                Transport CO₂ Emissions (kg CO₂)
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={co2ChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Baseline" fill="#f97316" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Alternative" fill="#0F3D2E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* AI Interpretation Panel */}
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 dark:text-emerald-100">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                AI Trade-Off Interpreter
              </div>
              <button
                type="button"
                onClick={handleInterpret}
                disabled={loadingAi}
                className="rounded-xl bg-[#0F3D2E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
              >
                {loadingAi ? 'Analyzing...' : 'Explain Results with AI'}
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)]">
              {aiNote
                ? aiNote.interpretation
                : 'Click "Explain Results with AI" to generate a plain-language interpretation of these deterministic exposure, CO₂, cost, and practicality trade-offs.'}
            </p>
            {aiNote && (
              <div className="mt-1.5 text-[10px] font-medium text-[var(--text-secondary)]">
                Source: {aiNote.aiMode === 'gemini-live' ? 'Live Gemini Explanation' : 'Rule-Based Demo Explanation'} • Numbers computed deterministically.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
