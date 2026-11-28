import type {
  AirQualitySnapshot,
  AqiStandard,
  ChatMessage,
  DailyBriefingData,
  DailyRoutinePlan,
  SimulationResult,
  UserProfile,
} from '../types/aerosaathi';

export interface CityLocation {
  id: number;
  name: string;
  admin1: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface ApiHealth {
  ok: boolean;
  aiConfigured: boolean;
  model: string;
}

/** Shared transport: consistent JSON handling and bounded request duration. */
async function requestJson<T>(url: string, errorMessage: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    ...(body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    signal: AbortSignal.timeout(65000),
  });
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const detail = payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
      ? payload.error : `${errorMessage} (HTTP ${response.status})`;
    throw new Error(detail);
  }
  return response.json() as Promise<T>;
}

export function checkApiHealth(): Promise<ApiHealth> {
  return requestJson('/api/health', 'Health endpoint failed');
}

export async function searchCityLocations(query: string): Promise<CityLocation[]> {
  const data = await requestJson<{ results?: CityLocation[] }>(`/api/geocode?q=${encodeURIComponent(query)}`, 'City lookup failed');
  return data.results ?? [];
}

export function fetchAirQualitySnapshot(params: {
  latitude: number;
  longitude: number;
  city: string;
  country?: string;
}): Promise<AirQualitySnapshot> {
  const url = `/api/air-quality?lat=${params.latitude}&lon=${params.longitude}` +
    `&city=${encodeURIComponent(params.city)}&country=${encodeURIComponent(params.country || '')}`;
  return requestJson(url, 'Air quality request failed');
}

export function requestAiRoutine(params: {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  focusNote?: string;
}): Promise<DailyRoutinePlan> {
  return requestJson('/api/ai/routine', 'Routine request failed', params);
}

export function requestSimulationInterpretation(params: {
  simulation: SimulationResult;
  profile: UserProfile;
}): Promise<{ aiMode: 'gemini-live' | 'rule-based-demo'; interpretation: string }> {
  return requestJson('/api/ai/interpret-simulation', 'Interpretation request failed', params);
}

export function sendAssistantMessage(params: {
  question: string;
  history: ChatMessage[];
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  simulation?: SimulationResult | null;
}): Promise<ChatMessage> {
  return requestJson('/api/ai/chat', 'Assistant request failed', params);
}

export function requestDailyBriefing(params: {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  simulation?: SimulationResult | null;
}): Promise<DailyBriefingData> {
  return requestJson('/api/ai/briefing', 'Briefing request failed', params);
}

export function getDisplayAqi(
  snapshot: AirQualitySnapshot,
  standard: AqiStandard
): {
  value: number;
  category: string;
  standardLabel: string;
  note: string;
} {
  if (standard === 'US_EPA') {
    return {
      value: snapshot.usEpa.aqi,
      category: snapshot.usEpa.category,
      standardLabel: 'US EPA AQI (PM2.5)',
      note: snapshot.usEpa.note,
    };
  }
  return {
    value: snapshot.cpcb.aqi,
    category: snapshot.cpcb.category,
    standardLabel: 'India CPCB NAQI',
    note: snapshot.cpcb.regulatoryNote,
  };
}
