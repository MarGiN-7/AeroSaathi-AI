import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Timer,
} from 'lucide-react';
import type { DailyRoutinePlan, RoutineSlot } from '../types/aerosaathi';

interface RoutinePlannerProps {
  plan: DailyRoutinePlan | null;
  loading: boolean;
  onRegenerate: (focusNote?: string) => void;
}

const DOMAIN_BADGE: Record<RoutineSlot['impactDomain'], { label: string; cls: string }> = {
  personal_exposure: {
    label: 'Reduces Personal Exposure',
    cls: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200',
  },
  emissions: {
    label: 'Cuts Emissions',
    cls: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
  both: {
    label: 'Lowers Exposure + Emissions',
    cls: 'bg-teal-100 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200',
  },
};

const SLOT_ICONS: Record<string, string> = {
  morning: '🌅',
  exercise: '🏃',
  school_commute: '🎒',
  work_commute: '🚇',
  household_chores: '🧹',
  indoor_ventilation: '🪟',
  shopping: '🛒',
  evening_activities: '🌆',
  sleep_prep: '🌙',
};

export const RoutinePlanner: React.FC<RoutinePlannerProps> = ({
  plan,
  loading,
  onRegenerate,
}) => {
  const [focusNote, setFocusNote] = useState('');
  const [viewMode, setViewMode] = useState<'timeline' | 'compare'>('timeline');
  const [expandedSlot, setExpandedSlot] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" />
                {plan?.aiMode === 'gemini-live'
                  ? plan.modelLabel
                  : 'Rule-Based Demonstration Mode'}
              </span>
            </div>
            <h1 className="font-display mt-2 text-2xl font-bold">
              {plan?.headline || 'AI Daily Routine Optimizer'}
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
              {plan?.summary ||
                'Generates a personalized 9-slot daily schedule aligned to hourly PM2.5 dips, family sensitivity, commute distance, and budget.'}
            </p>
          </div>

          <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-1 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                viewMode === 'timeline' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Timer className="inline h-3 w-3 mr-1" />
              Visual Timeline
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compare')}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                viewMode === 'compare' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-secondary)]'
              }`}
            >
              Before vs After
            </button>
          </div>
        </div>

        {/* Customization & Regenerate */}
        <div className="mt-5 flex flex-wrap gap-2">
          <input
            type="text"
            value={focusNote}
            onChange={(e) => setFocusNote(e.target.value)}
            placeholder="Customize today's routine (e.g., 'Working from home', 'Child has evening tuition', 'Zero budget')..."
            className="flex-1 min-w-[240px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onRegenerate(focusNote)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F3D2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Generating...' : 'Regenerate Routine'}
          </button>
        </div>
      </div>

      {loading && !plan && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-[var(--bg-surface-muted)]" />
          ))}
        </div>
      )}

      {plan && viewMode === 'timeline' && (
        <div className="relative">
          {/* Vertical timeline line */}
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-[var(--border-subtle)] hidden sm:block" />

          <div className="space-y-3">
            {plan.slots.map((slot, idx) => {
              const domain = DOMAIN_BADGE[slot.impactDomain];
              const icon = SLOT_ICONS[slot.id] || '📌';
              const isExpanded = expandedSlot === slot.id;

              return (
                <div key={slot.id} className="relative sm:pl-14">
                  {/* Timeline node */}
                  <div className="absolute left-3.5 top-4 hidden sm:flex h-5 w-5 items-center justify-center rounded-full border-2 border-emerald-500 bg-[var(--bg-surface)] text-sm z-10">
                    <span className="text-[10px]">{idx + 1}</span>
                  </div>

                  <article
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs cursor-pointer hover:border-emerald-300 transition-colors"
                    onClick={() => setExpandedSlot(isExpanded ? null : slot.id)}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{icon}</span>
                        <div>
                          <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                            {slot.optimizedTime}
                          </div>
                          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                            {slot.title}
                          </h2>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${domain.cls}`}>
                          {domain.label}
                        </span>
                        <span className="text-[var(--text-secondary)] text-xs">
                          {isExpanded ? '▲' : '▼'}
                        </span>
                      </div>
                    </div>

                    {/* Always visible: optimized activity */}
                    <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50/60 px-3 py-2 text-xs dark:border-emerald-800 dark:bg-emerald-950/30">
                      <span className="font-semibold text-emerald-800 dark:text-emerald-300">✓ Optimized: </span>
                      <span className="text-[var(--text-primary)]">{slot.optimizedActivity}</span>
                    </div>

                    {/* Expanded details */}
                    {isExpanded && (
                      <div className="mt-4 space-y-3">
                        {/* Before → After comparison */}
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs opacity-70">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                              Before ({slot.originalTime})
                            </div>
                            <p className="text-[var(--text-primary)] line-through">{slot.originalActivity}</p>
                          </div>
                          <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-3 text-xs dark:border-emerald-800 dark:bg-emerald-950/30">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
                              After ({slot.optimizedTime})
                            </div>
                            <p className="font-medium text-[var(--text-primary)]">{slot.optimizedActivity}</p>
                          </div>
                        </div>

                        <div className="grid gap-3 text-xs sm:grid-cols-3">
                          <div className="rounded-xl bg-[var(--bg-canvas)] p-3">
                            <div className="font-semibold text-[var(--text-primary)] mb-1">What to do</div>
                            <p className="text-[var(--text-secondary)]">{slot.whatToDo}</p>
                          </div>
                          <div className="rounded-xl bg-[var(--bg-canvas)] p-3">
                            <div className="font-semibold text-[var(--text-primary)] mb-1">Why today</div>
                            <p className="text-[var(--text-secondary)]">{slot.whyRelevant}</p>
                          </div>
                          <div className="rounded-xl bg-[var(--bg-canvas)] p-3">
                            <div className="font-semibold text-[var(--text-primary)] mb-1">Alternative</div>
                            <p className="text-[var(--text-secondary)]">{slot.alternative}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11px]">
                          <span className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Benefit: {slot.expectedBenefit}
                          </span>
                          <span className="text-[var(--text-secondary)] max-w-sm">
                            ⚠ {slot.uncertaintyAndSafety}
                          </span>
                        </div>
                      </div>
                    )}
                  </article>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {plan && viewMode === 'compare' && (
        <div className="space-y-4">
          {plan.slots.map((slot) => {
            const domain = DOMAIN_BADGE[slot.impactDomain];
            const icon = SLOT_ICONS[slot.id] || '📌';
            return (
              <article
                key={slot.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg">{icon}</span>
                    <h2 className="font-display text-base font-bold">{slot.title}</h2>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${domain.cls}`}>
                    {domain.label}
                  </span>
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-11 md:items-center">
                  <div className="md:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs opacity-80">
                    <div className="font-semibold text-[var(--text-secondary)]">
                      Before ({slot.originalTime})
                    </div>
                    <p className="mt-1 text-[var(--text-primary)] line-through">{slot.originalActivity}</p>
                  </div>
                  <div className="hidden md:flex md:col-span-1 justify-center">
                    <ArrowRight className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="md:col-span-5 rounded-xl border border-emerald-300 bg-emerald-50/70 p-3 text-xs dark:border-emerald-800 dark:bg-emerald-950/30">
                    <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                      After ({slot.optimizedTime})
                    </div>
                    <p className="mt-1 font-medium text-[var(--text-primary)]">
                      {slot.optimizedActivity}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">What to consider:</span>
                    <p className="mt-0.5 text-[var(--text-secondary)]">{slot.whatToDo}</p>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">Why relevant today:</span>
                    <p className="mt-0.5 text-[var(--text-secondary)]">{slot.whyRelevant}</p>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">Practical alternative:</span>
                    <p className="mt-0.5 text-[var(--text-secondary)]">{slot.alternative}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11px]">
                  <span className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    Benefit: {slot.expectedBenefit}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    Uncertainty &amp; safety: {slot.uncertaintyAndSafety}
                  </span>
                </div>
              </article>
            );
          })}

          <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4 text-xs text-[var(--text-secondary)]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{plan.safetyDisclaimer}</span>
          </div>
        </div>
      )}

      {plan && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4 text-xs text-[var(--text-secondary)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{plan.safetyDisclaimer}</span>
        </div>
      )}
    </div>
  );
};
