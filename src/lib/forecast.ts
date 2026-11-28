import type { HourlyForecastPoint } from '../types/aerosaathi';

export function findBestOutdoorWindows(hourly: HourlyForecastPoint[]): {
  bestWindowLabel: string;
  bestWindowAvgPm25: number;
  peakAvoidLabel: string;
  peakAvoidMaxPm25: number;
} {
  const next24 = hourly.slice(0, 24);
  if (next24.length < 2) {
    return {
      bestWindowLabel: '13:00 – 15:00',
      bestWindowAvgPm25: next24[0]?.pm25 ?? 0,
      peakAvoidLabel: '07:00 – 09:00',
      peakAvoidMaxPm25: next24[0]?.pm25 ?? 0,
    };
  }

  let bestIdx = 0;
  let bestAvg = Infinity;
  let peakIdx = 0;
  let peakMax = -Infinity;

  for (let i = 0; i < next24.length - 1; i++) {
    const avg = (next24[i].pm25 + next24[i + 1].pm25) / 2;
    if (avg < bestAvg) {
      bestAvg = avg;
      bestIdx = i;
    }
    const maxPair = Math.max(next24[i].pm25, next24[i + 1].pm25);
    if (maxPair > peakMax) {
      peakMax = maxPair;
      peakIdx = i;
    }
  }

  const formatRange = (idx: number) => {
    const start = next24[idx]?.hourLabel ?? '13:00';
    const endHour = ((next24[idx + 1]?.hourOfDay ?? 14) + 1) % 24;
    const end = `${String(endHour).padStart(2, '0')}:00`;
    return `${start} – ${end}`;
  };

  return {
    bestWindowLabel: formatRange(bestIdx),
    bestWindowAvgPm25: Math.round(bestAvg * 10) / 10,
    peakAvoidLabel: formatRange(peakIdx),
    peakAvoidMaxPm25: Math.round(peakMax * 10) / 10,
  };
}

export function getPm25AtHour(hourly: HourlyForecastPoint[], hourOfDay: number): number {
  if (hourly.length === 0) return 150;
  const match = hourly.slice(0, 24).find((p) => p.hourOfDay === hourOfDay);
  if (match) return match.pm25;
  return hourly[0].pm25;
}

export function getDaytimeAveragePm25(hourly: HourlyForecastPoint[]): number {
  const next24 = hourly.slice(0, 24);
  if (next24.length === 0) return 150;
  const sum = next24.reduce((acc, p) => acc + p.pm25, 0);
  return Math.round((sum / next24.length) * 10) / 10;
}

