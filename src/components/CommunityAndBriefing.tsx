import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileText,
  Printer,
  RefreshCw,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { requestDailyBriefing } from '../lib/api';
import type {
  AirQualitySnapshot,
  CommunityState,
  DailyBriefingData,
  SimulationResult,
  UserProfile,
} from '../types/aerosaathi';

interface CommunityAndBriefingProps {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  simulation: SimulationResult;
  community: CommunityState;
  onUpdateCommunity: (next: CommunityState) => void;
  briefing: DailyBriefingData | null;
  onSetBriefing: (b: DailyBriefingData) => void;
}

const COMMUNITY_ACTIONS = [
  {
    id: 'act-noidle',
    title: 'Zero-Idling School & Gate Pledge',
    detail: 'Switch off vehicle ignition while waiting >30 seconds outside schools/markets.',
    dailyCo2SavedKg: 0.45,
  },
  {
    id: 'act-carpool',
    title: 'Shared Neighborhood / Office Carpool',
    detail: 'Combine at least 2–3 solo riders into one shared vehicle or switch to Metro.',
    dailyCo2SavedKg: 2.1,
  },
  {
    id: 'act-noburn',
    title: 'Report Open Leaf / Waste Burning Locally',
    detail: 'Use official municipal grievance portals (e.g., Green Delhi / CPCB Sameer) instead of burning garden waste.',
    dailyCo2SavedKg: 0.3,
  },
  {
    id: 'act-batch',
    title: 'Errand Batching & Midday Shifting',
    detail: 'Consolidate evening errands into one midday trip.',
    dailyCo2SavedKg: 0.65,
  },
];

export const CommunityAndBriefing: React.FC<CommunityAndBriefingProps> = ({
  profile,
  snapshot,
  simulation,
  community,
  onUpdateCommunity,
  briefing,
  onSetBriefing,
}) => {
  const [hypotheticalHouseholds, setHypotheticalHouseholds] = useState(50);
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const toggleAction = (id: string) => {
    const exists = community.completedActionIds.includes(id);
    const nextIds = exists
      ? community.completedActionIds.filter((x) => x !== id)
      : [...community.completedActionIds, id];

    const savedDaily = COMMUNITY_ACTIONS.filter((a) => nextIds.includes(a.id)).reduce(
      (sum, a) => sum + a.dailyCo2SavedKg,
      0
    );

    onUpdateCommunity({
      ...community,
      completedActionIds: nextIds,
      personalDailyCo2SavedKg: Math.round(savedDaily * 100) / 100,
      lastUpdated: new Date().toISOString(),
    });
  };

  const handleGenerateBriefing = async () => {
    setLoadingBrief(true);
    try {
      const res = await requestDailyBriefing({ profile, snapshot, simulation });
      onSetBriefing(res);
    } finally {
      setLoadingBrief(false);
    }
  };

  const handleCopyShareCard = async () => {
    if (!briefing) return;
    const text = [
      `AeroSaathi AI — ${briefing.headline}`,
      `Conditions: ${briefing.conditionsSummary}`,
      `3 Practical Actions:`,
      ...briefing.threePracticalActions.map((a, i) => `${i + 1}. ${a}`),
      `Commute: ${briefing.commuteRecommendation}`,
      `Note: Personal action card; mode=${briefing.aiMode}`,
    ].join('\n');
    await navigator.clipboard.writeText(text).catch(() => undefined);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2500);
  };

  const collectiveMonthlyKg = Math.round(
    (community.personalDailyCo2SavedKg || 1.1) * 22 * hypotheticalHouseholds
  );

  return (
    <div className="space-y-6">
      {/* Daily Smog Briefing & Printable Action Card */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xs">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
              <FileText className="h-3.5 w-3.5" />
              Personalized Daily Smog Briefing
            </span>
            <h1 className="font-display mt-2 text-2xl font-bold">
              Shareable Clean-Air Action Card &amp; Community Hub
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleGenerateBriefing}
              disabled={loadingBrief}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingBrief ? 'animate-spin' : ''}`} />
              {loadingBrief ? 'Updating...' : 'Refresh Briefing'}
            </button>
            <button
              type="button"
              onClick={handleCopyShareCard}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedMsg ? 'Copied!' : 'Copy Summary'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Card
            </button>
          </div>
        </div>

        {briefing && (
          <div className="mt-5 rounded-2xl border-2 border-emerald-700/30 bg-[var(--bg-canvas)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold">{briefing.headline}</h2>
                <p className="text-xs text-[var(--text-secondary)]">{briefing.conditionsSummary}</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                <Sparkles className="h-3 w-3" />
                {briefing.aiMode === 'gemini-live' ? 'Live Gemini' : 'Rule-Based Demo'}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 text-xs">
              <div className="space-y-2">
                <div className="font-bold text-[var(--text-primary)]">Key Pollution Concern</div>
                <p className="text-[var(--text-secondary)]">{briefing.keyConcern}</p>
                <div className="font-bold text-[var(--text-primary)] pt-1">Activity Adjustments</div>
                <ul className="list-disc pl-4 space-y-1 text-[var(--text-secondary)]">
                  {briefing.activityChanges.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-[var(--text-primary)]">
                  3 Practical Household Actions Today
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-[var(--text-primary)] font-medium">
                  {briefing.threePracticalActions.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ol>
                <div className="font-bold text-[var(--text-primary)] pt-1">
                  Sustainable Transport &amp; Expected Benefits
                </div>
                <p className="text-[var(--text-secondary)]">{briefing.commuteRecommendation}</p>
                <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                  {briefing.potentialBenefits}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Community Action Hub */}
      <section className="no-print grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Users className="h-5 w-5 text-emerald-600" />
              Personal Action Tracker &amp; Pledges (Local Device)
            </h2>
            <span className="font-mono-num rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
              {community.personalDailyCo2SavedKg} kg CO₂/day tracked
            </span>
          </div>

          <div className="space-y-2.5">
            {COMMUNITY_ACTIONS.map((act) => {
              const done = community.completedActionIds.includes(act.id);
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => toggleAction(act.id)}
                  className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-left text-xs transition-colors ${
                    done
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-muted)]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        done ? 'text-emerald-600' : 'text-[var(--text-secondary)]'
                      }`}
                    />
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">{act.title}</div>
                      <p className="mt-0.5 text-[var(--text-secondary)]">{act.detail}</p>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 font-semibold text-emerald-700 dark:text-emerald-300">
                    ~{act.dailyCo2SavedKg} kg/d
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 pt-2 text-xs">
            <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="flex justify-between font-semibold">
                <span>Weekly Carpool / Transit Days Goal</span>
                <span className="font-mono-num">{community.carpoolDaysPerWeek} days/wk</span>
              </div>
              <input
                type="range"
                min={0}
                max={7}
                value={community.carpoolDaysPerWeek}
                onChange={(e) =>
                  onUpdateCommunity({
                    ...community,
                    carpoolDaysPerWeek: Number(e.target.value),
                  })
                }
                className="mt-2 w-full accent-emerald-600"
              />
            </label>

            <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <span className="font-semibold">Personal Clean-Air Commitment Note</span>
              <input
                type="text"
                value={community.customGoalText}
                onChange={(e) =>
                  onUpdateCommunity({ ...community, customGoalText: e.target.value })
                }
                placeholder="e.g., Carpool 3x/week with neighbors"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
              />
            </label>
          </div>
        </div>

        {/* Transparent Collective Estimator (Explicitly Hypothetical, Zero Fake Members) */}
        <div className="lg:col-span-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-emerald-600" />
            <h2 className="font-display text-base font-bold">
              Transparent Collective Impact Estimator
            </h2>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[11px] text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
            <strong>Honest Accounting Notice:</strong> AeroSaathi never fabricates live community
            member counts or fake leaderboards. This calculator scales <em>your</em> selected actions
            across a hypothetical neighborhood adoption slider to model potential collective impact.
          </div>

          <label className="block text-xs">
            <div className="flex justify-between font-semibold">
              <span>Hypothetical Participating Households (RWA / School)</span>
              <span className="font-mono-num">{hypotheticalHouseholds} homes</span>
            </div>
            <input
              type="range"
              min={5}
              max={500}
              step={5}
              value={hypotheticalHouseholds}
              onChange={(e) => setHypotheticalHouseholds(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </label>

          <div className="rounded-2xl border border-emerald-300 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
            <div className="text-xs text-[var(--text-secondary)]">
              Modeled Monthly Collective CO₂ Avoided (22 commute days)
            </div>
            <div className="font-mono-num mt-1 text-3xl font-extrabold text-emerald-800 dark:text-emerald-200">
              {collectiveMonthlyKg.toLocaleString()} kg CO₂
            </div>
            <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
              Formula: ({community.personalDailyCo2SavedKg || 1.1} kg/day per household × 22 days ×{' '}
              {hypotheticalHouseholds} participating homes). Reduces greenhouse gases &amp; local
              vehicle exhaust; citywide AQI still depends on regional meteorology &amp; all sectors.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
