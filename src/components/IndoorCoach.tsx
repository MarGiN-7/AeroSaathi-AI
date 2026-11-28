import React, { useState } from 'react';
import { AlertCircle, CheckSquare, Home, ShieldCheck } from 'lucide-react';
import { INDOOR_COACH_LIBRARY } from '../data/demoScenario';
import type { AirQualitySnapshot, IndoorCoachAction, UserProfile } from '../types/aerosaathi';

interface IndoorCoachProps {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
}

const TIER_META: Record<
  IndoorCoachAction['tier'],
  { label: string; badgeCls: string }
> = {
  zero_cost: {
    label: 'Zero-Cost Action',
    badgeCls: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  },
  low_cost: {
    label: 'Low-Cost Improvement',
    badgeCls: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  },
  long_term: {
    label: 'Long-Term Investment',
    badgeCls: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  },
};

export const IndoorCoach: React.FC<IndoorCoachProps> = ({ profile, snapshot }) => {
  const [tierFilter, setTierFilter] = useState<'all' | IndoorCoachAction['tier']>('all');
  const [roomType, setRoomType] = useState('Bedroom (120–180 sq ft)');
  const [indoorSmoke, setIndoorSmoke] = useState(false);

  const visibleActions = INDOOR_COACH_LIBRARY.filter(
    (a) => tierFilter === 'all' || a.tier === tierFilter
  );

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
              <Home className="h-3.5 w-3.5" />
              Tailored Indoor Exposure Reduction
            </span>
            <h1 className="font-display mt-2 text-2xl font-bold">Smart Indoor Air Coach</h1>
            <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
              Practical actions adapted to your cooking fuel ({profile.cookingHabit.replace(/_/g, ' ')}),
              ventilation ({profile.ventilationType.replace(/_/g, ' ')}), budget (₹
              {profile.monthlyBudgetINR}/mo), and today&apos;s cleanest outdoor window (
              <strong className="font-mono-num">{snapshot.recommendedWindows.bestWindowLabel}</strong>).
            </p>
          </div>
        </div>

        {/* Context Selector Bar */}
        <div className="mt-5 grid gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:grid-cols-3 text-xs">
          <label className="block">
            <span className="font-semibold">Target Room</span>
            <select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2"
            >
              <option>Bedroom (120–180 sq ft)</option>
              <option>Living Room (220–320 sq ft)</option>
              <option>Kitchen / Dining Area</option>
              <option>Study / Home Office</option>
            </select>
          </label>

          <label className="flex items-center gap-2 pt-4 sm:pt-5">
            <input
              type="checkbox"
              checked={indoorSmoke}
              onChange={(e) => setIndoorSmoke(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            <span>Incense, candles, or mosquito coils used indoors</span>
          </label>

          <div className="flex items-end gap-1.5">
            {(
              [
                ['all', 'All'],
                ['zero_cost', 'Zero-Cost'],
                ['low_cost', 'Low-Cost'],
                ['long_term', 'Long-Term'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTierFilter(val)}
                className={`flex-1 rounded-xl border px-2 py-2 text-[11px] font-semibold ${
                  tierFilter === val
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {indoorSmoke && (
          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Priority Indoor Source Alert:</strong> Burning coils, candles, or incense
              inside a sealed {roomType} can push indoor PM2.5 higher than outdoor winter smog.
              Eliminating indoor combustion is your highest-impact zero-cost step today.
            </span>
          </div>
        )}
      </section>

      {/* Safety Guardrail Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4 text-xs text-[var(--text-secondary)]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <span>
          <strong>Science &amp; Safety Standard:</strong> AeroSaathi never recommends ozone
          generators, unverified ionizers, or unsafe DIY electrical builds, and clearly notes that
          indoor houseplants cannot substitute for mechanical HEPA filtration or source removal.
        </span>
      </div>

      {/* Action Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {visibleActions.map((action) => {
          const meta = TIER_META[action.tier];
          return (
            <article
              key={action.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeCls}`}>
                    {meta.label}
                  </span>
                  <span className="font-mono-num text-xs font-bold text-[var(--text-primary)]">
                    {action.estimatedCostINR}
                  </span>
                </div>
                <h2 className="font-display mt-2 text-base font-bold">{action.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {action.reasoning}
                </p>

                <ul className="mt-3 space-y-1.5 text-xs">
                  {action.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-[11px]">
                <div className="text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">Ventilation vs Filtration Trade-off:</strong>{' '}
                  {action.ventilationTradeOff}
                </div>
                {action.avoidNote && (
                  <div className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                    {action.avoidNote}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
