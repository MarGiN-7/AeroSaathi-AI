import type { AqiStandard } from '../types/aerosaathi';

export interface SeverityVisuals {
  badgeClass: string;
  accentHex: string;
  borderClass: string;
  surfaceTintClass: string;
  textClass: string;
  levelLabel: string;
  shortAction: string;
}

export function getSeverityVisuals(aqi: number, standard: AqiStandard): SeverityVisuals {
  if (standard === 'CPCB_NAQI') {
    if (aqi <= 50) {
      return {
        badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700',
        accentHex: '#10b981',
        borderClass: 'border-emerald-300 dark:border-emerald-800',
        surfaceTintClass: 'bg-emerald-50/70 dark:bg-emerald-950/30',
        textClass: 'text-emerald-700 dark:text-emerald-300',
        levelLabel: 'Level 1 / 6 — Low Risk',
        shortAction: 'Normal outdoor activity and natural cross-ventilation are suitable.',
      };
    }
    if (aqi <= 100) {
      return {
        badgeClass: 'bg-lime-100 text-lime-900 border-lime-300 dark:bg-lime-950/60 dark:text-lime-200 dark:border-lime-700',
        accentHex: '#65a30d',
        borderClass: 'border-lime-300 dark:border-lime-800',
        surfaceTintClass: 'bg-lime-50/70 dark:bg-lime-950/30',
        textClass: 'text-lime-700 dark:text-lime-300',
        levelLabel: 'Level 2 / 6 — Mild Caution',
        shortAction: 'Routine activities fine; sensitive individuals monitor symptoms near traffic.',
      };
    }
    if (aqi <= 200) {
      return {
        badgeClass: 'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700',
        accentHex: '#d97706',
        borderClass: 'border-amber-300 dark:border-amber-800',
        surfaceTintClass: 'bg-amber-50/70 dark:bg-amber-950/30',
        textClass: 'text-amber-700 dark:text-amber-300',
        levelLabel: 'Level 3 / 6 — Moderate Smog',
        shortAction: 'Shift outdoor workouts to midday dips; reduce prolonged traffic-corridor exposure.',
      };
    }
    if (aqi <= 300) {
      return {
        badgeClass: 'bg-orange-100 text-orange-950 border-orange-300 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-700',
        accentHex: '#ea580c',
        borderClass: 'border-orange-300 dark:border-orange-800',
        surfaceTintClass: 'bg-orange-50/70 dark:bg-orange-950/30',
        textClass: 'text-orange-700 dark:text-orange-300',
        levelLabel: 'Level 4 / 6 — Poor Air',
        shortAction: 'Move exercise indoors, limit outdoor play, use N95 masks in transit.',
      };
    }
    if (aqi <= 400) {
      return {
        badgeClass: 'bg-rose-100 text-rose-950 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700',
        accentHex: '#dc2626',
        borderClass: 'border-rose-300 dark:border-rose-800',
        surfaceTintClass: 'bg-rose-50/70 dark:bg-rose-950/30',
        textClass: 'text-rose-700 dark:text-rose-300',
        levelLabel: 'Level 5 / 6 — Very Poor Smog',
        shortAction: 'Avoid outdoor exertion, seal peak-hour infiltration, switch to enclosed/remote commute.',
      };
    }
    return {
      badgeClass: 'bg-purple-100 text-purple-950 border-purple-300 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-700',
      accentHex: '#9333ea',
      borderClass: 'border-purple-300 dark:border-purple-800',
      surfaceTintClass: 'bg-purple-50/70 dark:bg-purple-950/30',
      textClass: 'text-purple-700 dark:text-purple-300',
      levelLabel: 'Level 6 / 6 — Severe Emergency',
      shortAction: 'Stay indoors except essential travel; wear fitted N95 outdoors and protect sensitive groups.',
    };
  }

  // US EPA breakpoints
  if (aqi <= 50) {
    return {
      badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700',
      accentHex: '#10b981',
      borderClass: 'border-emerald-300 dark:border-emerald-800',
      surfaceTintClass: 'bg-emerald-50/70 dark:bg-emerald-950/30',
      textClass: 'text-emerald-700 dark:text-emerald-300',
      levelLabel: 'US EPA Tier 1 / 6 — Good',
      shortAction: 'Air quality poses little or no risk.',
    };
  }
  if (aqi <= 100) {
    return {
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700',
      accentHex: '#eab308',
      borderClass: 'border-amber-300 dark:border-amber-800',
      surfaceTintClass: 'bg-amber-50/70 dark:bg-amber-950/30',
      textClass: 'text-amber-700 dark:text-amber-300',
      levelLabel: 'US EPA Tier 2 / 6 — Moderate',
      shortAction: 'Unusually sensitive individuals should reduce prolonged outdoor exertion.',
    };
  }
  if (aqi <= 150) {
    return {
      badgeClass: 'bg-orange-100 text-orange-950 border-orange-300 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-700',
      accentHex: '#f97316',
      borderClass: 'border-orange-300 dark:border-orange-800',
      surfaceTintClass: 'bg-orange-50/70 dark:bg-orange-950/30',
      textClass: 'text-orange-700 dark:text-orange-300',
      levelLabel: 'US EPA Tier 3 / 6 — Sensitive Alert',
      shortAction: 'Children, elderly, and asthma groups should reduce prolonged outdoor exertion.',
    };
  }
  if (aqi <= 200) {
    return {
      badgeClass: 'bg-rose-100 text-rose-950 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700',
      accentHex: '#ef4444',
      borderClass: 'border-rose-300 dark:border-rose-800',
      surfaceTintClass: 'bg-rose-50/70 dark:bg-rose-950/30',
      textClass: 'text-rose-700 dark:text-rose-300',
      levelLabel: 'US EPA Tier 4 / 6 — Unhealthy',
      shortAction: 'Everyone should reduce heavy outdoor exertion; keep indoor air clean.',
    };
  }
  if (aqi <= 300) {
    return {
      badgeClass: 'bg-purple-100 text-purple-950 border-purple-300 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-700',
      accentHex: '#9333ea',
      borderClass: 'border-purple-300 dark:border-purple-800',
      surfaceTintClass: 'bg-purple-50/70 dark:bg-purple-950/30',
      textClass: 'text-purple-700 dark:text-purple-300',
      levelLabel: 'US EPA Tier 5 / 6 — Very Unhealthy',
      shortAction: 'Avoid outdoor physical activity; run indoor filtration if available.',
    };
  }
  return {
    badgeClass: 'bg-fuchsia-100 text-fuchsia-950 border-fuchsia-300 dark:bg-fuchsia-950/60 dark:text-fuchsia-200 dark:border-fuchsia-700',
    accentHex: '#7e22ce',
    borderClass: 'border-fuchsia-300 dark:border-fuchsia-800',
    surfaceTintClass: 'bg-fuchsia-50/70 dark:bg-fuchsia-950/30',
    textClass: 'text-fuchsia-700 dark:text-fuchsia-300',
    levelLabel: 'US EPA Tier 6 / 6 — Hazardous',
    shortAction: 'Emergency air conditions: stay indoors and wear fitted N95 if travel is unavoidable.',
  };
}
