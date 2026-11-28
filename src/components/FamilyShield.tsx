import React, { useState } from 'react';
import { HeartPulse, PhoneCall, Plus, ShieldAlert, Trash2, Users } from 'lucide-react';
import type {
  AgeGroup,
  AirQualitySnapshot,
  FamilyMemberProfile,
  SensitiveGroup,
  UserProfile,
} from '../types/aerosaathi';

interface FamilyShieldProps {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  onUpdateMembers: (members: FamilyMemberProfile[]) => void;
}

const GROUP_GUIDANCE: Array<{
  id: string;
  title: string;
  appliesWhen: string;
  lowToMod: string;
  highSmog: string;
  source: string;
}> = [
  {
    id: 'children',
    title: 'Children & Infants',
    appliesWhen: 'Developing lungs breathe more air per kg body weight.',
    lowToMod: 'Play outdoors away from main roads; avoid idling school buses.',
    highSmog:
      'Shift physical education & playground time indoors when CPCB AQI > 200. Never place masks on infants under 2 years.',
    source: 'WHO Air Quality & Child Health / CPCB Advisory',
  },
  {
    id: 'elderly',
    title: 'Elderly Adults (60+)',
    appliesWhen: 'Higher baseline risk of cardiopulmonary irritation during smog spikes.',
    lowToMod: 'Morning walks after fog clears (~11:00+); monitor comfort.',
    highSmog:
      'Skip early-morning outdoor walks; do gentle indoor stretching and keep windows shut during peak hours.',
    source: 'CPCB / MoHFW Winter Air Health Guidance',
  },
  {
    id: 'pregnant',
    title: 'Pregnant Individuals',
    appliesWhen: 'Reducing fine particulate exposure supports maternal & fetal comfort.',
    lowToMod: 'Avoid smoky kitchens and passive tobacco smoke; use exhaust fans.',
    highSmog:
      'Minimize outdoor commute exposure during peak inversion, prioritize clean indoor sleeping zones.',
    source: 'WHO Ambient Air Pollution Guidance',
  },
  {
    id: 'asthma',
    title: 'People with Asthma / Respiratory Sensitivity',
    appliesWhen: 'Fine PM2.5 and NO₂ can trigger airway irritation.',
    lowToMod: 'Follow your physician’s existing action plan; avoid smoky incense/coils.',
    highSmog:
      'Keep prescribed rescue inhalers accessible as directed by your doctor, stay indoors during AQI > 200, and seek medical care promptly if symptoms worsen.',
    source: 'WHO / GINA General Environmental Precaution',
  },
  {
    id: 'outdoor_worker',
    title: 'Outdoor Workers & Field Commuters',
    appliesWhen: 'Prolonged roadside or construction-dust exposure.',
    lowToMod: 'Take shaded rest breaks away from tailpipes; hydrate regularly.',
    highSmog:
      'Use a well-fitted BIS/NIOSH N95 respirator during high-dust/smog shifts and rotate heavy tasks to midday dispersion hours when feasible.',
    source: 'CPCB / Occupational Exposure Reduction Guidance',
  },
  {
    id: 'healthy_adult',
    title: 'Healthy Adults',
    appliesWhen: 'Even healthy lungs experience acute irritation under Severe smog.',
    lowToMod: 'Great time to shift short car trips to Metro/bus or off-peak walks.',
    highSmog:
      'Move high-intensity running/cycling indoors; do not assume fitness offsets Severe PM2.5.',
    source: 'WHO / CPCB Public Advisory',
  },
];

export const FamilyShield: React.FC<FamilyShieldProps> = ({
  profile,
  snapshot,
  onUpdateMembers,
}) => {
  const [label, setLabel] = useState('');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('adult');
  const [sensitivity, setSensitivity] = useState<SensitiveGroup>('none');

  const highSmog = snapshot.cpcb.aqi > 200;

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = label.trim();
    if (!clean) return;
    const next: FamilyMemberProfile = {
      id: `fm-${Date.now()}`,
      label: clean.slice(0, 40),
      ageGroup,
      sensitivity,
    };
    onUpdateMembers([...profile.familyMembers, next]);
    setLabel('');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
              <Users className="h-3.5 w-3.5" />
              Non-Identifying Household Protection
            </span>
            <h1 className="font-display mt-2 text-2xl font-bold">Family Shield</h1>
            <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
              Evidence-informed daily precautions tailored to age groups and sensitivities in{' '}
              <strong>{profile.city}</strong> (Current CPCB AQI:{' '}
              <strong className="font-mono-num">{snapshot.cpcb.aqi}</strong> — {snapshot.cpcb.category}).
            </p>
          </div>
        </div>

        {/* Non-medical disclaimer & Emergency warning */}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Not Medical Advice:</strong> AeroSaathi AI does not diagnose conditions,
              prescribe medication, or estimate individual disease risk. Always consult a qualified
              clinician for personal medical decisions.
            </span>
          </div>
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100">
            <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>
              <strong>When to Seek Medical Care:</strong> For persistent wheezing, shortness of
              breath, chest tightness, dizziness, or bluish lips, seek urgent medical evaluation
              rather than relying on this assistant.
            </span>
          </div>
        </div>
      </section>

      {/* Household Profiles */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs">
        <h2 className="font-display text-base font-bold">
          Household Member Profiles (Stored Locally, No Personal Identifiers)
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {profile.familyMembers.map((m) => (
            <div
              key={m.id}
              className="flex items-start justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs"
            >
              <div>
                <div className="font-bold text-[var(--text-primary)]">{m.label}</div>
                <div className="mt-1 text-[var(--text-secondary)]">
                  Group: {m.ageGroup.replace(/_/g, ' ')}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  {m.sensitivity === 'none'
                    ? 'General precautions'
                    : `Focus: ${m.sensitivity.replace(/_/g, ' ')}`}
                </div>
                <div className="mt-2 rounded-lg bg-[var(--bg-surface)] px-2 py-1 text-[11px]">
                  {highSmog
                    ? m.ageGroup === 'infant_child' || m.ageGroup === 'elderly'
                      ? 'Stay indoors during peak smog; avoid morning/evening outdoor exertion.'
                      : 'Use fitted N95 outdoors; prefer enclosed transit.'
                    : 'Normal routine with midday ventilation window.'}
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${m.label}`}
                onClick={() =>
                  onUpdateMembers(profile.familyMembers.filter((x) => x.id !== m.id))
                }
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-rose-100 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddMember} className="mt-4 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Non-identifying label (e.g., 'Parent 65+' or 'Teen Student')"
            className="flex-1 min-w-[210px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
          <select
            value={ageGroup}
            onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
          >
            <option value="infant_child">Child</option>
            <option value="teen">Teen</option>
            <option value="adult">Adult</option>
            <option value="elderly">Elderly</option>
          </select>
          <select
            value={sensitivity}
            onChange={(e) => setSensitivity(e.target.value as SensitiveGroup)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
          >
            <option value="none">No special sensitivity</option>
            <option value="asthma_respiratory">Respiratory sensitivity</option>
            <option value="pregnant">Pregnant</option>
            <option value="cardiovascular">Heart sensitivity</option>
            <option value="outdoor_worker">Outdoor worker</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
          >
            <Plus className="h-3.5 w-3.5" /> Add Profile
          </button>
        </form>
      </section>

      {/* All 6 Evidence-Informed Group Cards */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {GROUP_GUIDANCE.map((g) => (
          <article
            key={g.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs"
          >
            <div>
              <div className="flex items-center gap-2">
                <HeartPulse className="h-4 w-4 text-emerald-600" />
                <h3 className="font-display text-base font-bold">{g.title}</h3>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{g.appliesWhen}</p>
              <div
                className={`mt-3 rounded-xl p-3 text-xs ${
                  highSmog
                    ? 'border border-orange-200 bg-orange-50/70 dark:border-orange-900 dark:bg-orange-950/30'
                    : 'border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30'
                }`}
              >
                <div className="font-semibold text-[var(--text-primary)]">
                  {highSmog
                    ? `Today (CPCB AQI ${snapshot.cpcb.aqi}):`
                    : `Current Conditions (CPCB AQI ${snapshot.cpcb.aqi}):`}
                </div>
                <p className="mt-1 text-[var(--text-primary)]">
                  {highSmog ? g.highSmog : g.lowToMod}
                </p>
              </div>
            </div>
            <div className="mt-3 border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--text-secondary)]">
              Reference: {g.source}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
