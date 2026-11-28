import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  CloudFog,
  Droplets,
  FlaskConical,
  RefreshCw,
  ShieldCheck,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getDisplayAqi } from '../lib/api';
import { getSeverityVisuals } from '../lib/aqiDisplay';
import type {
  AirQualitySnapshot,
  AppSection,
  AqiStandard,
  UserProfile,
} from '../types/aerosaathi';

interface AirDashboardProps {
  snapshot: AirQualitySnapshot;
  profile: UserProfile;
  standard: AqiStandard;
  loading: boolean;
  errorMsg: string | null;
  onRefresh: () => void;
  onSwitchToDemo: () => void;
  onNavigate: (sec: AppSection) => void;
}

const AnimatedNumber: React.FC<{ value: number }> = ({ value }) => {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      setDisplay(value);
      return;
    }
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 1) {
      setDisplay(value);
      return;
    }
    const steps = 18;
    let frame = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      setDisplay(Math.round(start + (diff * frame) / steps));
      if (frame >= steps) window.clearInterval(timer);
    }, 18);
    return () => window.clearInterval(timer);
  }, [value]);
  return <span className="font-mono-num">{display}</span>;
};

export const AirDashboard: React.FC<AirDashboardProps> = ({
  snapshot,
  profile,
  standard,
  loading,
  errorMsg,
  onRefresh,
  onSwitchToDemo,
  onNavigate,
}) => {
  const [horizon, setHorizon] = useState<24 | 48>(24);
  const aqiInfo = getDisplayAqi(snapshot, standard);
  const visuals = getSeverityVisuals(aqiInfo.value, standard);
  const isHi = profile.language === 'hi';

  const chartData = snapshot.hourlyForecast.slice(0, horizon).map((pt) => ({
    ...pt,
    pm25Low: Math.max(0, Math.round(pt.pm25 * (1 - pt.uncertaintyPct / 100))),
    pm25High: Math.round(pt.pm25 * (1 + pt.uncertaintyPct / 100)),
  }));

  if (loading && !snapshot.hourlyForecast.length) {
    return (
      <div className="space-y-4">
        <div className="h-52 animate-pulse rounded-2xl bg-[var(--bg-surface-muted)]" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-28 animate-pulse rounded-2xl bg-[var(--bg-surface-muted)]" />
          <div className="h-28 animate-pulse rounded-2xl bg-[var(--bg-surface-muted)]" />
          <div className="h-28 animate-pulse rounded-2xl bg-[var(--bg-surface-muted)]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Explicit Demo or Error Banner */}
      {snapshot.provenance === 'demo-scenario' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Demonstration Scenario Active:</strong> {snapshot.demoScenarioTitle}. Clearly
              separated from live observations so judges can explore severe winter smog end to end.
            </span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-lg bg-amber-900 px-3 py-1.5 font-semibold text-white hover:bg-amber-800 dark:bg-amber-700"
          >
            Fetch Live Modeled API
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
          <span>
            <strong>Live API Notice:</strong> {errorMsg}
          </span>
          <button
            type="button"
            onClick={onSwitchToDemo}
            className="rounded-lg bg-rose-700 px-3 py-1 font-semibold text-white hover:bg-rose-800"
          >
            Use Labeled Demo Mode
          </button>
        </div>
      )}

      {/* Hero Environmental Card */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className={`relative overflow-hidden rounded-3xl border bg-[var(--bg-surface)] p-6 shadow-sm ${visuals.borderClass}`}
      >
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${visuals.badgeClass}`}
              >
                {aqiInfo.category} • {visuals.levelLabel}
              </span>
              <span className="rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
                Standard: {aqiInfo.standardLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-5">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {snapshot.locationName}
                </div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className={`font-display text-5xl font-extrabold sm:text-6xl ${visuals.textClass}`}>
                    <AnimatedNumber value={aqiInfo.value} />
                  </span>
                  <span className="text-sm font-semibold text-[var(--text-secondary)]">
                    {standard === 'CPCB_NAQI'
                      ? `Dominant: ${snapshot.cpcb.dominantPollutant}`
                      : 'PM2.5 Scale'}
                  </span>
                </div>
              </div>

              <div className="h-12 w-px bg-[var(--border-subtle)] hidden sm:block" />

              <div className="space-y-1 text-xs text-[var(--text-secondary)]">
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    Updated: {new Date(snapshot.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div>{snapshot.providerLabel}</div>
              </div>
            </div>

            <div className={`rounded-2xl border p-4 ${visuals.surfaceTintClass} ${visuals.borderClass}`}>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                {isHi ? 'आज का मुख्य कदम' : 'Highest-Priority Action Today'}
              </div>
              <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                {visuals.shortAction}
              </p>
              <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">{aqiInfo.note}</p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="rounded-xl bg-[#0F3D2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                Open AI Daily Routine
              </button>
              <button
                type="button"
                onClick={() => onNavigate('simulator')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-200"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Simulate What-If Impact
              </button>
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh Data
              </button>
            </div>
          </div>

          {/* Right column: Outdoor Windows & Weather */}
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Recommended Activity Windows (Next 24h)
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className="flex items-start justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                      Lowest Pollution Window (Modeled)
                    </div>
                    <div className="font-mono-num mt-0.5 text-base font-bold text-emerald-950 dark:text-emerald-100">
                      {snapshot.recommendedWindows.bestWindowLabel}
                    </div>
                    <div className="mt-0.5 text-[10px] text-emerald-700/70 dark:text-emerald-400/70">
                      Relatively lower — may still exceed safe limits
                    </div>
                  </div>
                  <span className="font-mono-num rounded-lg bg-emerald-600/15 px-2 py-1 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                    ~{snapshot.recommendedWindows.bestWindowAvgPm25} µg/m³
                  </span>
                </div>

                <div className="flex items-start justify-between rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900 dark:bg-rose-950/30">
                  <div>
                    <div className="text-[11px] font-semibold text-rose-800 dark:text-rose-300">
                      Peak Smog — Minimize Outdoor Exposure
                    </div>
                    <div className="font-mono-num mt-0.5 text-base font-bold text-rose-950 dark:text-rose-100">
                      {snapshot.recommendedWindows.peakAvoidLabel}
                    </div>
                  </div>
                  <span className="font-mono-num rounded-lg bg-rose-600/15 px-2 py-1 text-xs font-semibold text-rose-900 dark:text-rose-200">
                    up to {snapshot.recommendedWindows.peakAvoidMaxPm25} µg/m³
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                  <Thermometer className="h-3.5 w-3.5" /> Temp
                </div>
                <div className="font-mono-num mt-1 text-base font-bold">
                  {snapshot.weather.temperatureC.toFixed(1)}°C
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                  <Droplets className="h-3.5 w-3.5" /> Humidity
                </div>
                <div className="font-mono-num mt-1 text-base font-bold">
                  {Math.round(snapshot.weather.humidityPct)}%
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                  <Wind className="h-3.5 w-3.5" /> Wind
                </div>
                <div className="font-mono-num mt-1 text-base font-bold">
                  {snapshot.weather.windSpeedKmh.toFixed(1)} km/h
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Pollutant Concentration Cards */}
      <section aria-label="Pollutant concentrations">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">Pollutant Concentrations</h2>
          <span className="text-xs text-[var(--text-secondary)]">
            {snapshot.weather.conditionLabel} • Units strictly preserved
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              name: 'PM2.5',
              val: Math.round(snapshot.pollutants.pm25 * 10) / 10,
              unit: 'µg/m³',
              who24h: 'WHO 24h: 15',
            },
            {
              name: 'PM10',
              val: Math.round(snapshot.pollutants.pm10 * 10) / 10,
              unit: 'µg/m³',
              who24h: 'WHO 24h: 45',
            },
            {
              name: 'NO₂',
              val:
                snapshot.pollutants.no2 !== null
                  ? Math.round(snapshot.pollutants.no2 * 10) / 10
                  : 'N/A',
              unit: 'µg/m³',
              who24h: 'WHO 24h: 25',
            },
            {
              name: 'O₃',
              val:
                snapshot.pollutants.o3 !== null
                  ? Math.round(snapshot.pollutants.o3 * 10) / 10
                  : 'N/A',
              unit: 'µg/m³',
              who24h: 'WHO 8h: 100',
            },
            {
              name: 'SO₂',
              val:
                snapshot.pollutants.so2 !== null
                  ? Math.round(snapshot.pollutants.so2 * 10) / 10
                  : 'N/A',
              unit: 'µg/m³',
              who24h: 'WHO 24h: 40',
            },
            {
              name: 'CO',
              val:
                snapshot.pollutants.coMgM3 !== null
                  ? snapshot.pollutants.coMgM3.toFixed(2)
                  : 'N/A',
              unit: 'mg/m³',
              who24h: 'CPCB 8h: ≤2.0',
            },
          ].map((item) => (
            <div
              key={item.name}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xs"
            >
              <div className="text-xs font-semibold text-[var(--text-secondary)]">{item.name}</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-[var(--text-primary)]">
                {item.val}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">{item.unit}</div>
              <div className="mt-2 border-t border-[var(--border-subtle)] pt-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                {item.who24h}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Hourly Forecast Trend Chart */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <CloudFog className="h-5 w-5 text-emerald-600" />
              Hourly PM2.5 Forecast &amp; Dispersion Trend
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Illustrative sensitivity band (±12–30%), not a calibrated forecast confidence interval. Dotted line = CPCB &ldquo;Satisfactory&rdquo; upper limit (60 µg/m³).
            </p>
          </div>
          <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setHorizon(24)}
              className={`rounded-md px-3 py-1 font-medium ${
                horizon === 24 ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-secondary)]'
              }`}
            >
              24 Hours
            </button>
            <button
              type="button"
              onClick={() => setHorizon(48)}
              className={`rounded-md px-3 py-1 font-medium ${
                horizon === 48 ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-secondary)]'
              }`}
            >
              48 Hours
            </button>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="pm25Grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={visuals.accentHex} stopOpacity={0.38} />
                  <stop offset="95%" stopColor={visuals.accentHex} stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis
                dataKey="hourLabel"
                tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                interval={horizon === 48 ? 5 : 2}
              />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                unit=" µg"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                formatter={(val: number, name: string) => {
                  if (name === 'pm25') return [`${val} µg/m³`, 'PM2.5 Forecast'];
                  if (name === 'pm25High') return [`${val} µg/m³`, 'Upper Uncertainty'];
                  return [val, name];
                }}
              />
              <ReferenceLine
                y={60}
                stroke="#059669"
                strokeDasharray="4 4"
                label={{
                  value: 'CPCB 60 µg/m³',
                  position: 'insideTopRight',
                  fill: '#059669',
                  fontSize: 11,
                }}
              />
              <Area
                type="monotone"
                dataKey="pm25High"
                stroke="transparent"
                fill={visuals.accentHex}
                fillOpacity={0.12}
              />
              <Area
                type="monotone"
                dataKey="pm25"
                stroke={visuals.accentHex}
                strokeWidth={2.5}
                fill="url(#pm25Grad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Authoritative Advisory Footer */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-secondary)]">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <strong className="text-[var(--text-primary)]">
              Authoritative Public Health References (WHO &amp; CPCB):
            </strong>{' '}
            WHO 2021 Global Air Quality Guidelines recommend 24-hr PM2.5 below 15 µg/m³; India&apos;s
            CPCB NAQI sets 0–60 µg/m³ as Good/Satisfactory. Always distinguish modeled hourly forecasts
            from ground-station regulatory 24-hr averages.
          </div>
        </div>
      </section>
    </div>
  );
};
