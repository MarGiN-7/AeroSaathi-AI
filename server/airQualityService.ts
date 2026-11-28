import {
  calculateCpcbNaqi,
  calculateUsEpaAqiFromPm25,
  findBestOutdoorWindows,
} from '../src/lib/calculators.ts';
import type { AirQualitySnapshot, HourlyForecastPoint } from '../src/types/aerosaathi.ts';

interface CacheEntry {
  snapshot: AirQualitySnapshot;
  cachedAtMs: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 128;
const MAX_STALE_AGE_MS = 60 * 60 * 1000;
const snapshotCache = new Map<string, CacheEntry>();

function weatherCodeToLabel(code: number | undefined): string {
  if (code === undefined) return 'Observed atmospheric conditions';
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy / haze';
  if (code === 45 || code === 48) return 'Fog / mist (low dispersion)';
  if (code >= 51 && code <= 67) return 'Light rain / drizzle';
  if (code >= 80 && code <= 82) return 'Rain showers';
  return 'Mixed urban weather';
}

export async function searchLocations(query: string) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=6&language=en&format=json`;
  const resp = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!resp.ok) {
    throw new Error(`Geocoding service responded with HTTP ${resp.status}`);
  }
  const data = (await resp.json()) as {
    results?: Array<{
      id: number;
      name: string;
      country?: string;
      admin1?: string;
      latitude: number;
      longitude: number;
    }>;
  };
  return (data.results ?? []).map((item) => ({
    id: item.id,
    name: item.name,
    admin1: item.admin1 ?? '',
    country: item.country ?? '',
    latitude: item.latitude,
    longitude: item.longitude,
  }));
}

export async function fetchLiveAirQuality(params: {
  latitude: number;
  longitude: number;
  locationName?: string;
  country?: string;
}): Promise<AirQualitySnapshot> {
  const lat = Number(params.latitude.toFixed(3));
  const lon = Number(params.longitude.toFixed(3));
  const cacheKey = `${lat},${lon}`;
  const cached = snapshotCache.get(cacheKey);
  const nowMs = Date.now();
  const location = { locationName: params.locationName || `${lat}, ${lon}`, country: params.country || '' };

  if (cached && nowMs - cached.cachedAtMs < CACHE_TTL_MS) {
    return {
      ...cached.snapshot,
      ...location,
      provenance: 'cached-modeled',
    };
  }

  const aqUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${lat}&longitude=${lon}` +
    `&current=pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone` +
    `&hourly=pm2_5,pm10,nitrogen_dioxide,ozone` +
    `&forecast_days=3&timezone=auto`;

  const wxUrl =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
    `&timezone=auto`;

  try {
    const [aqResp, wxResp] = await Promise.all([
      fetch(aqUrl, { signal: AbortSignal.timeout(9000) }),
      fetch(wxUrl, { signal: AbortSignal.timeout(9000) }),
    ]);

    if (!aqResp.ok || !wxResp.ok) {
      throw new Error(
        `Upstream provider error (AQ: ${aqResp.status}, Weather: ${wxResp.status})`
      );
    }

    const aqJson = (await aqResp.json()) as {
      current?: {
        time?: string;
        pm2_5?: number;
        pm10?: number;
        nitrogen_dioxide?: number;
        sulphur_dioxide?: number;
        carbon_monoxide?: number;
        ozone?: number;
      };
      hourly?: {
        time: string[];
        pm2_5: Array<number | null>;
        pm10: Array<number | null>;
        nitrogen_dioxide: Array<number | null>;
        ozone: Array<number | null>;
      };
    };

    const wxJson = (await wxResp.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        wind_speed_10m?: number;
        weather_code?: number;
      };
    };

    const cur = aqJson.current ?? {};
    if (typeof cur.pm2_5 !== "number" || typeof cur.pm10 !== "number" || !Number.isFinite(cur.pm2_5) || !Number.isFinite(cur.pm10) || cur.pm2_5 < 0 || cur.pm10 < 0) throw new Error("Current particulate data unavailable");
    const pm25 = cur.pm2_5;
    const pm10 = cur.pm10;
    const no2 = cur.nitrogen_dioxide ?? null;
    const so2 = cur.sulphur_dioxide ?? null;
    const o3 = cur.ozone ?? null;
    // Open-Meteo CO is in ug/m3; CPCB NAQI CO breakpoint uses mg/m3 (divide by 1000).
    const coMgM3 =
      typeof cur.carbon_monoxide === 'number'
        ? Math.round((cur.carbon_monoxide / 1000) * 100) / 100
        : null;

    const pollutants = { pm25, pm10, no2, so2, o3, coMgM3 };
    const cpcb = calculateCpcbNaqi(pollutants);
    const usEpa = calculateUsEpaAqiFromPm25(pm25);

    if (!cur.time) throw new Error("Current forecast timestamp unavailable");
    const times = aqJson.hourly?.time ?? [];
    const hourlyForecast: HourlyForecastPoint[] = times.map((isoTime, idx) => ({ isoTime, idx })).filter(({isoTime, idx}) => isoTime >= (cur.time || "") && typeof aqJson.hourly?.pm2_5?.[idx] === "number" && Number.isFinite(aqJson.hourly.pm2_5[idx]) && (aqJson.hourly.pm2_5[idx] ?? -1) >= 0 && typeof aqJson.hourly?.pm10?.[idx] === "number" && Number.isFinite(aqJson.hourly.pm10[idx]) && (aqJson.hourly.pm10[idx] ?? -1) >= 0).slice(0, 48).map(({isoTime, idx}, horizonIndex) => {
      const hPm25 = Number(aqJson.hourly?.pm2_5?.[idx] ?? pm25);
      const hPm10 = Number(aqJson.hourly?.pm10?.[idx] ?? pm10);
      const hNo2 = aqJson.hourly?.nitrogen_dioxide?.[idx] ?? null;
      const hO3 = aqJson.hourly?.ozone?.[idx] ?? null;
      const hCpcb = calculateCpcbNaqi({
        pm25: hPm25,
        pm10: hPm10,
        no2: hNo2,
        so2,
        o3: hO3,
        coMgM3,
      });
      const hUs = calculateUsEpaAqiFromPm25(hPm25);
      const localHour = Number(isoTime.slice(11, 13));
      const hourOfDay = Number.isInteger(localHour) && localHour >= 0 && localHour <= 23 ? localHour : idx % 24;

      return {
        time: isoTime,
        hourLabel: `${String(hourOfDay).padStart(2, '0')}:00`,
        hourOfDay,
        pm25: Math.round(hPm25 * 10) / 10,
        pm10: Math.round(hPm10 * 10) / 10,
        no2: hNo2 !== null ? Math.round(hNo2 * 10) / 10 : null,
        o3: hO3 !== null ? Math.round(hO3 * 10) / 10 : null,
        cpcbAqi: hCpcb.aqi,
        usAqi: hUs.aqi,
        uncertaintyPct: horizonIndex < 6 ? 12 : horizonIndex < 24 ? 20 : 30,
      };
    });

    if (hourlyForecast.length < 24) throw new Error("Insufficient forecast data");
    const recommendedWindows = findBestOutdoorWindows(hourlyForecast);
    const nowIso = new Date().toISOString();

    const snapshot: AirQualitySnapshot = {
      locationName: params.locationName || `${lat}, ${lon}`,
      country: params.country || '',
      latitude: lat,
      longitude: lon,
      timestamp: cur.time || nowIso,
      fetchedAt: nowIso,
      provenance: 'live-modeled',
      providerLabel: 'Open-Meteo CAMS / Atmospheric Model (Live API)',
      pollutants,
      weather: {
        temperatureC: Number(wxJson.current?.temperature_2m ?? 0),
        humidityPct: Number(wxJson.current?.relative_humidity_2m ?? 0),
        windSpeedKmh: Number(wxJson.current?.wind_speed_10m ?? 0),
        conditionLabel: weatherCodeToLabel(wxJson.current?.weather_code),
      },
      cpcb: {
        ...cpcb,
        regulatoryNote:
          'CPCB NAQI breakpoints applied to current hourly modeled concentrations (official daily NAQI uses 24-hr rolling averages).',
      },
      usEpa: {
        ...usEpa,
        note: 'US EPA PM2.5 breakpoints (2024), applied to hourly modeled data and capped at 500 for display; not official daily AQI.',
      },
      hourlyForecast,
      recommendedWindows,
    };

    // Bounded FIFO cache prevents unbounded growth across location queries.
    snapshotCache.delete(cacheKey);
    if (snapshotCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = snapshotCache.keys().next().value;
      if (oldest !== undefined) snapshotCache.delete(oldest);
    }
    snapshotCache.set(cacheKey, { snapshot, cachedAtMs: nowMs });
    return snapshot;
  } catch (err) {
    if (cached && nowMs - cached.cachedAtMs < MAX_STALE_AGE_MS) {
      return {
        ...cached.snapshot,
        ...location,
        provenance: 'cached-modeled',
        providerLabel: `${cached.snapshot.providerLabel} (Stale Cache Fallback)`,
      };
    }
    throw err;
  }
}
