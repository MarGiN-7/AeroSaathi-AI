import React from 'react';
import { BookOpen, Database, RotateCcw, ShieldCheck } from 'lucide-react';
import { TRANSPORT_SPECS } from '../lib/calculators';
import type { AirQualitySnapshot, UserProfile } from '../types/aerosaathi';

interface TransparencySettingsProps {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  aiConfigured: boolean;
  onResetProfile: () => void;
  onLoadDemo: () => void;
}

export const TransparencySettings: React.FC<TransparencySettingsProps> = ({
  profile,
  snapshot,
  aiConfigured,
  onResetProfile,
  onLoadDemo,
}) => {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5" />
          Responsible AI &amp; Scientific Transparency
        </span>
        <h1 className="font-display mt-2 text-2xl font-bold">
          Data Sources, Methodology &amp; Settings
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
          Every quantitative claim in AeroSaathi AI originates from Open-Meteo atmospheric models,
          deterministic documented equations, or an explicitly labeled demonstration scenario.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="font-semibold text-[var(--text-secondary)]">Active Data Provenance</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">{snapshot.provenance}</div>
            <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{snapshot.providerLabel}</div>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="font-semibold text-[var(--text-secondary)]">Generative AI Status</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">
              {aiConfigured ? 'Live Gemini API Configured' : 'Rule-Based Demonstration Mode'}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              Keys remain strictly server-side in .env
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="font-semibold text-[var(--text-secondary)]">Stored Household</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">
              {profile.city} ({profile.householdSize} members)
            </div>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={onLoadDemo}
                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                Load Judge Demo
              </button>
              <button
                type="button"
                onClick={onResetProfile}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-medium"
              >
                <RotateCcw className="h-3 w-3" /> Reset Local Data
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Methodology & Limitations */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs space-y-3 text-xs">
          <h2 className="font-display text-base font-bold flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-600" />
            AQI Standards &amp; Data Providers
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-secondary)]">
            <li>
              <strong>Live Air Quality &amp; Weather:</strong> Open-Meteo Air Quality API (CAMS
              global/regional atmospheric model, hourly PM2.5, PM10, NO₂, SO₂, CO, O₃) and
              Open-Meteo Weather Forecast API.
            </li>
            <li>
              <strong>CPCB NAQI vs. US EPA AQI:</strong> Calculated via distinct linear interpolation
              breakpoints and never mixed. Open-Meteo CO (µg/m³) is divided by 1,000 to match CPCB
              CO breakpoints (mg/m³).
            </li>
            <li>
              <strong>Important Limitation:</strong> Modeled atmospheric grids can smooth out
              hyper-local roadside hotspots or sudden fire/construction plumes, and hourly values
              differ from official 24-hour regulatory averages.
            </li>
          </ul>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs space-y-3 text-xs">
          <h2 className="font-display text-base font-bold flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-600" />
            Exposure Proxy &amp; Known Limitations
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-secondary)]">
            <li>
              <strong>Exposure Proxy (µg·h/m³):</strong> Calculated as ambient PM2.5 × mode/exertion
              multiplier × duration. This is a simplified comparative proxy—NOT a clinical estimate
              of inhaled or lung-deposited dose.
            </li>
            <li>
              <strong>Indoor Air:</strong> Without an indoor sensor, indoor PM2.5 uses disclosed
              infiltration multipliers (e.g., 72% open windows, 45% midday-only, ~14–19% with HEPA).
            </li>
            <li>
              <strong>Climate vs. Local Air Quality:</strong> Individual CO₂ savings help curb
              greenhouse gas emissions; they do not cause a 1:1 drop in citywide AQI.
            </li>
          </ul>
        </div>
      </section>

      {/* Documented Emission Factors Table */}
      <section className="overflow-x-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs">
        <h2 className="font-display mb-3 text-base font-bold">
          Documented Transport Emission Factors
        </h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] text-[11px] uppercase text-[var(--text-secondary)]">
            <tr>
              <th className="py-2 pr-4">Mode</th>
              <th className="py-2 pr-4">Emission Factor</th>
              <th className="py-2 pr-4">Indicative Speed</th>
              <th className="py-2">Basis / Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {Object.entries(TRANSPORT_SPECS).map(([key, spec]) => (
              <tr key={key}>
                <td className="py-2.5 pr-4 font-semibold">{spec.label}</td>
                <td className="font-mono-num py-2.5 pr-4">
                  {spec.kgCo2PerPkm} kg CO₂/{spec.usesOccupancyDivision ? 'vkm' : 'pkm'}
                </td>
                <td className="font-mono-num py-2.5 pr-4">
                  {spec.speedKmh > 0 ? `${spec.speedKmh} km/h` : 'N/A'}
                </td>
                <td className="py-2.5 text-[var(--text-secondary)]">{spec.sourceNote}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
