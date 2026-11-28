import React, { useState } from 'react';
import { AlertTriangle, CarFront, CheckCircle2, Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { compareCommuteModes } from '../lib/calculators';
import type { AirQualitySnapshot, UserProfile } from '../types/aerosaathi';

interface CleanCommuteProps {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
}

export const CleanCommute: React.FC<CleanCommuteProps> = ({ profile, snapshot }) => {
  const [distanceKm, setDistanceKm] = useState(profile.commuteDistanceKm || 10);
  const rows = compareCommuteModes(
    distanceKm,
    snapshot.pollutants.pm25,
    snapshot.cpcb.aqi
  );

  const highSmog = snapshot.cpcb.aqi > 200;
  const recommendedMode = highSmog
    ? rows.find((r) => r.mode === 'public_transit')
    : rows.find((r) => r.mode === 'cycling') || rows[0];

  // CO2 chart data — green gradient by value
  const co2ChartData = rows.map((r) => ({
    label: r.label,
    value: r.dailyCo2Kg,
    mode: r.mode,
  }));

  // Exposure proxy chart data — amber/red for high exposure
  const exposureChartData = rows.map((r) => ({
    label: r.label,
    value: r.exposureProxyUgH,
    tier: r.exposureTier,
    mode: r.mode,
  }));

  const tierColor: Record<string, string> = {
    Low: '#059669',
    Moderate: '#d97706',
    High: '#dc2626',
    'Very High': '#7c3aed',
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
              <CarFront className="h-3.5 w-3.5" />
              Scenario Estimates (WRI India / DEFRA Factors)
            </span>
            <h1 className="font-display mt-2 text-2xl font-bold">
              Clean Commute Intelligence
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
              Compares 7 commute choices across CO₂ emissions, indicative INR cost, time, and
              personal PM2.5 exposure proxy—recognizing that zero-emission cycling/walking is not
              lowest-exposure during severe winter smog.
            </p>
          </div>

          <label className="w-56 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
            <div className="flex justify-between font-semibold">
              <span>One-way Distance</span>
              <span className="font-mono-num">{distanceKm} km</span>
            </div>
            <input
              type="range"
              min={1}
              max={40}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </label>
        </div>

        {/* Balanced AI-grounded recommendation banner */}
        {recommendedMode && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/70 p-4 text-xs dark:border-emerald-800 dark:bg-emerald-950/30">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <div className="font-bold text-[var(--text-primary)]">
                Balanced Recommendation for CPCB AQI {snapshot.cpcb.aqi} ({snapshot.cpcb.category}):{' '}
                {recommendedMode.label} (or Remote Work when feasible)
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                {highSmog
                  ? `At ${Math.round(snapshot.pollutants.pm25)} µg/m³ PM2.5, enclosed Metro/CNG bus keeps daily emissions low (${recommendedMode.dailyCo2Kg} kg CO₂/day) while shielding riders from strenuous roadside inhalation seen in open cycling/walking.`
                  : `With moderate particulate levels, zero-emission cycling or public transit offers both low CO₂ and manageable exposure.`}
              </p>
            </div>
          </div>
        )}

        <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span>
            Scenario estimates use standard urban average speeds and published emission factors; live
            turn-by-turn route traffic is not integrated. One-way distance shown; round-trip used for calculations.
          </span>
        </div>
      </section>

      {/* Two Separate Charts — different units on independent axes */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Chart 1: CO2 Emissions */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs">
          <h2 className="font-display mb-1 text-sm font-bold">
            Daily Transport CO₂ Emissions
          </h2>
          <p className="mb-3 text-[11px] text-[var(--text-secondary)]">
            kg CO₂ per commuter per day (round trip, WRI India factors)
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={co2ChartData} margin={{ top: 4, right: 8, left: -18, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={56}
                />
                <YAxis tick={{ fontSize: 10 }} unit=" kg" />
                <Tooltip
                  formatter={(val: number) => [`${val} kg CO₂/day`, 'Emissions']}
                  contentStyle={{ fontSize: '11px', borderRadius: '8px' }}
                />
                <Bar dataKey="value" radius={[5, 5, 0, 0]}>
                  {co2ChartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.value === 0 ? '#059669' : entry.value < 1 ? '#34d399' : entry.value < 2 ? '#fbbf24' : '#f97316'}
                    />
                  ))}
                  <LabelList dataKey="value" position="top" style={{ fontSize: '9px', fill: 'var(--text-secondary)' }} formatter={(v: number) => v > 0 ? v.toFixed(2) : '0'} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 2: Exposure Proxy */}
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs">
          <h2 className="font-display mb-1 text-sm font-bold">
            Commute Exposure Proxy
          </h2>
          <p className="mb-3 text-[11px] text-[var(--text-secondary)]">
            µg·h/m³ (ambient PM2.5 × exertion multiplier × travel time — not inhaled dose)
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={exposureChartData} margin={{ top: 4, right: 8, left: -8, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={56}
                />
                <YAxis tick={{ fontSize: 10 }} unit=" µg·h" />
                <Tooltip
                  formatter={(val: number) => [`${val} µg·h/m³`, 'Exposure Proxy']}
                  contentStyle={{ fontSize: '11px', borderRadius: '8px' }}
                />
                <Bar dataKey="value" radius={[5, 5, 0, 0]}>
                  {exposureChartData.map((entry, idx) => (
                    <Cell key={idx} fill={tierColor[entry.tier] || '#d97706'} />
                  ))}
                  <LabelList dataKey="value" position="top" style={{ fontSize: '9px', fill: 'var(--text-secondary)' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-[10px]">
            {Object.entries(tierColor).map(([tier, color]) => (
              <span key={tier} className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
                {tier}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Comparison Table */}
      <section className="overflow-x-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">CO₂ / Day</th>
              <th className="px-4 py-3">Indicative Cost</th>
              <th className="px-4 py-3">Round-Trip Time</th>
              <th className="px-4 py-3">Exposure Proxy</th>
              <th className="px-4 py-3">Trade-Off &amp; Safety</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {rows.map((r) => (
              <tr key={r.mode} className="hover:bg-[var(--bg-canvas)]">
                <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">{r.label}</td>
                <td className="font-mono-num px-4 py-3">{r.dailyCo2Kg} kg</td>
                <td className="font-mono-num px-4 py-3">₹{r.dailyCostINR}/day</td>
                <td className="font-mono-num px-4 py-3">{r.dailyTimeMin} min</td>
                <td className="px-4 py-3">
                  <span className="font-mono-num font-semibold">{r.exposureProxyUgH}</span>{' '}
                  <span className="text-[11px] text-[var(--text-secondary)]">µg·h/m³ ({r.exposureTier})</span>
                </td>
                <td className="px-4 py-3 max-w-sm">
                  <p className="text-[var(--text-secondary)]">{r.tradeOffNote}</p>
                  {r.severeSmogWarning && (
                    <p className="mt-1 flex items-start gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      {r.severeSmogWarning}
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-[11px] text-[var(--text-secondary)]">
          <strong>Note:</strong> CO₂ emissions and exposure proxy are measured in different, incomparable units (kg vs. µg·h/m³) and shown in separate charts above. Reducing personal CO₂ does not directly lower citywide AQI.
        </div>
      </section>
    </div>
  );
};
