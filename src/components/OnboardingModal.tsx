import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  MapPin,
  Search,
  Sparkles,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { PRESET_CITIES } from '../data/demoScenario';
import { searchCityLocations, type CityLocation } from '../lib/api';
import type {
  AgeGroup,
  SensitiveGroup,
  TransportMode,
  UserProfile,
} from '../types/aerosaathi';

interface OnboardingModalProps {
  open: boolean;
  profile: UserProfile;
  onClose: () => void;
  onSaveProfile: (next: UserProfile, fetchLive: boolean) => void;
  onLoadJudgeDemo: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  profile,
  onClose,
  onSaveProfile,
  onLoadJudgeDemo,
}) => {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [cityQuery, setCityQuery] = useState(profile.city);
  const [searchResults, setSearchResults] = useState<CityLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string>('');

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return; }
      if (event.key !== 'Tab') return;
      const elements = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]'));
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!first || !last) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || !elements.includes(document.activeElement as HTMLElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !elements.includes(document.activeElement as HTMLElement))) {
        event.preventDefault(); first.focus();
      }
    };
    dialog.addEventListener('keydown', onKey);
    return () => {
      dialog.removeEventListener('keydown', onKey);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [open]);

  if (!open) return null;

  const handleCitySearch = async () => {
    if (cityQuery.trim().length < 2) return;
    setSearching(true);
    try {
      const results = await searchCityLocations(cityQuery);
      setSearchResults(results);
      if (results.length === 0) {
        setGeoStatus('No matches found — choose a preset city or adjust spelling.');
      } else {
        setGeoStatus('');
      }
    } catch {
      setGeoStatus('Live location lookup unreachable right now — choose a preset city below.');
    } finally {
      setSearching(false);
    }
  };

  const handleGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser geolocation is unavailable; select a city manually.');
      return;
    }
    setGeoStatus('Requesting location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraft((prev) => ({
          ...prev,
          city: 'Current GPS Location',
          regionLabel: `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`,
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          isDemoHousehold: false,
        }));
        setGeoStatus('Approximate coordinates captured locally.');
      },
      () => {
        setGeoStatus('Location permission declined — manual city selection remains available.');
      },
      { timeout: 8000 }
    );
  };

  const toggleAgeGroup = (group: AgeGroup) => {
    setDraft((prev) => {
      const exists = prev.ageGroups.includes(group);
      const next = exists
        ? prev.ageGroups.filter((g) => g !== group)
        : [...prev.ageGroups, group];
      return { ...prev, ageGroups: next.length ? next : ['adult'] };
    });
  };

  const toggleSensitive = (group: SensitiveGroup) => {
    setDraft((prev) => {
      if (group === 'none') return { ...prev, sensitiveGroups: ['none'] };
      const withoutNone = prev.sensitiveGroups.filter((s) => s !== 'none');
      const exists = withoutNone.includes(group);
      const next = exists
        ? withoutNone.filter((s) => s !== group)
        : [...withoutNone, group];
      return { ...prev, sensitiveGroups: next.length ? next : ['none'] };
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close onboarding"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Step {step} of 3 — Personalize AeroSaathi AI
            </span>
            <h2 id="onboarding-title" className="font-display mt-0.5 text-xl font-bold">
              Tailor air quality advice to your household
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              onLoadJudgeDemo();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            1-Click Judge Demo (Delhi Winter Smog)
          </button>
        </div>

        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Preferences are stored in your browser. Relevant profile details and environmental context
          are sent to the AI service when requested. Optional fields can be skipped; avoid entering identifying medical details.
        </p>

        {/* Step 1: Location & Language */}
        {step === 1 && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCitySearch()}
                  placeholder="Search city (e.g. New Delhi, Lucknow, Bengaluru, London)"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleCitySearch}
                disabled={searching}
                className="rounded-xl bg-[#0F3D2E] px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
              >
                {searching ? 'Searching...' : 'Find City'}
              </button>
              <button
                type="button"
                onClick={handleGeolocation}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface-muted)]"
              >
                <Compass className="h-4 w-4 text-emerald-600" />
                Use GPS (Optional)
              </button>
            </div>

            {geoStatus && (
              <p role="status" className="text-xs text-amber-700 dark:text-amber-300">{geoStatus}</p>
            )}

            {searchResults.length > 0 && (
              <div className="grid gap-1.5 sm:grid-cols-2">
                {searchResults.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        city: loc.name,
                        regionLabel: [loc.admin1, loc.country].filter(Boolean).join(', '),
                        latitude: loc.latitude,
                        longitude: loc.longitude,
                        isDemoHousehold: false,
                      }));
                      setCityQuery(loc.name);
                      setSearchResults([]);
                    }}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-left text-xs hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30"
                  >
                    <span>
                      <strong>{loc.name}</strong>
                      <span className="block text-[var(--text-secondary)]">
                        {[loc.admin1, loc.country].filter(Boolean).join(', ')}
                      </span>
                    </span>
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  </button>
                ))}
              </div>
            )}

            <div>
              <div className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                Quick City Selection
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PRESET_CITIES.map((c) => {
                  const selected = draft.city === c.name && !draft.isDemoHousehold;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({
                          ...prev,
                          city: c.name,
                          regionLabel: c.country,
                          latitude: c.latitude,
                          longitude: c.longitude,
                          isDemoHousehold: false,
                        }));
                        setCityQuery(c.name);
                      }}
                      className={`rounded-xl border p-2.5 text-left text-xs transition-colors ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                          : 'border-[var(--border-subtle)] hover:bg-[var(--bg-surface-muted)]'
                      }`}
                    >
                      <div className="font-semibold text-[var(--text-primary)]">{c.name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">{c.note}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[var(--bg-surface-muted)] p-3 text-xs">
              <span>
                Selected: <strong>{draft.city}</strong> ({draft.latitude.toFixed(2)},{' '}
                {draft.longitude.toFixed(2)})
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[var(--text-secondary)]">Language:</span>
                <select
                  value={draft.language}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, language: e.target.value as 'en' | 'hi' }))
                  }
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Household & Schedule */}
        {step === 2 && (
          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs">
                <span className="font-semibold flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-emerald-600" /> Household Size
                </span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={draft.householdSize}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      householdSize: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-xs">
                <span className="font-semibold">One-way Commute Distance (km)</span>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={draft.commuteDistanceKm}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      commuteDistanceKm: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold">
                Age Groups in Household (Optional)
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['infant_child', 'Children (<12)'],
                    ['teen', 'Teens'],
                    ['adult', 'Adults'],
                    ['elderly', 'Elderly (60+)'],
                  ] as Array<[AgeGroup, string]>
                ).map(([key, label]) => {
                  const active = draft.ageGroups.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleAgeGroup(key)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        active
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold">
                Sensitive-Group Considerations (Optional — non-medical)
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['none', 'None specified'],
                    ['asthma_respiratory', 'Asthma / Respiratory sensitivity'],
                    ['pregnant', 'Pregnant member'],
                    ['cardiovascular', 'Heart sensitivity'],
                    ['outdoor_worker', 'Outdoor commuter / worker'],
                  ] as Array<[SensitiveGroup, string]>
                ).map(([key, label]) => {
                  const active = draft.sensitiveGroups.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleSensitive(key)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        active
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-xs">
                <span className="font-semibold">Work / School Start</span>
                <input
                  type="time"
                  value={draft.workSchoolStart}
                  onChange={(e) => setDraft((p) => ({ ...p, workSchoolStart: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs">
                <span className="font-semibold">Return Time</span>
                <input
                  type="time"
                  value={draft.workSchoolEnd}
                  onChange={(e) => setDraft((p) => ({ ...p, workSchoolEnd: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs">
                <span className="font-semibold">Primary Transport</span>
                <select
                  value={draft.preferredTransport}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      preferredTransport: e.target.value as TransportMode,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
                >
                  <option value="private_car">Private Car</option>
                  <option value="public_transit">Metro / Bus</option>
                  <option value="carpool">Carpool</option>
                  <option value="electric_vehicle">Electric 2W / EV</option>
                  <option value="cycling">Cycling</option>
                  <option value="walking">Walking</option>
                  <option value="remote_work">Remote / Hybrid</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {/* Step 3: Indoor Setup & Budget */}
        {step === 3 && (
          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs">
                <span className="font-semibold flex items-center gap-1.5">
                  <Wind className="h-3.5 w-3.5 text-emerald-600" /> Home Ventilation
                </span>
                <select
                  value={draft.ventilationType}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      ventilationType: e.target.value as UserProfile['ventilationType'],
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  <option value="natural_windows">Natural Windows / Balcony</option>
                  <option value="exhaust_fan">Windows + Kitchen/Bath Exhaust</option>
                  <option value="sealed_ac">Sealed / Split AC</option>
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-semibold">Primary Cooking Fuel</span>
                <select
                  value={draft.cookingHabit}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      cookingHabit: e.target.value as UserProfile['cookingHabit'],
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  <option value="lpg_png">LPG / Piped Natural Gas</option>
                  <option value="induction_electric">Electric / Induction</option>
                  <option value="solid_biomass">Solid Fuel / Biomass</option>
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] p-3 text-xs">
                <input
                  type="checkbox"
                  checked={draft.hasAirPurifier}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hasAirPurifier: e.target.checked,
                      purifierCount: e.target.checked ? Math.max(1, p.purifierCount) : 0,
                    }))
                  }
                  className="h-4 w-4 accent-emerald-600"
                />
                <span>
                  <strong className="block text-sm">Household owns HEPA Air Purifier</strong>
                  Used to tailor indoor sleep &amp; filtration advice
                </span>
              </label>

              <label className="block text-xs">
                <span className="font-semibold">Monthly Clean-Air &amp; Commute Budget (₹)</span>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={draft.monthlyBudgetINR}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      monthlyBudgetINR: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </label>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-surface-muted)]"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onSaveProfile({ ...draft, onboardingComplete: true }, true);
                onClose();
              }}
              className="rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:underline"
            >
              Skip optional &amp; Save
            </button>
          </div>

          <div className="flex gap-2">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="rounded-xl bg-[#0F3D2E] px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSaveProfile(
                    { ...draft, onboardingComplete: true, isDemoHousehold: false },
                    true
                  );
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Save &amp; Load Live Forecast
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
