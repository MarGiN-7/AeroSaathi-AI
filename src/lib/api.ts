import type {
  AirQualitySnapshot,
  AqiStandard,
  ChatMessage,
  DailyBriefingData,
  DailyRoutinePlan,
  SimulationResult,
  UserProfile,
} from '../types/aerosaathi';

export async function checkApiHealth(): Promise<{
  ok: boolean;
  aiConfigured: boolean;
  model: string;
}> {
  const resp = await fetch('/api/health');
  if (!resp.ok) throw new Error('Health endpoint failed');
  return resp.json();
}

export async function searchCityLocations(query: string): Promise<
  Array<{
    id: number;
    name: string;
    admin1: string;
    country: string;
    latitude: number;
    longitude: number;
  }>
> {
  const resp = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
  if (!resp.ok) throw new Error('City lookup failed');
  const data = await resp.json();
  return data.results ?? [];
}

export async function fetchAirQualitySnapshot(params: {
  latitude: number;
  longitude: number;
  city: string;
  country?: string;
}): Promise<AirQualitySnapshot> {
  const url =
    `/api/air-quality?lat=${params.latitude}&lon=${params.longitude}` +
    `&city=${encodeURIComponent(params.city)}` +
    `&country=${encodeURIComponent(params.country || '')}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${resp.status}`);
  }
  return resp.json();
}

export async function requestAiRoutine(params: {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  focusNote?: string;
}): Promise<DailyRoutinePlan> {
  const resp = await fetch('/api/ai/routine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!resp.ok) throw new Error('Routine request failed');
  return resp.json();
}

export async function requestSimulationInterpretation(params: {
  simulation: SimulationResult;
  profile: UserProfile;
}): Promise<{ aiMode: 'gemini-live' | 'rule-based-demo'; interpretation: string }> {
  const resp = await fetch('/api/ai/interpret-simulation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!resp.ok) throw new Error('Interpretation request failed');
  return resp.json();
}

export async function sendAssistantMessage(params: {
  question: string;
  history: ChatMessage[];
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  simulation?: SimulationResult | null;
}): Promise<ChatMessage> {
  const resp = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!resp.ok) throw new Error('Assistant request failed');
  return resp.json();
}

export async function requestDailyBriefing(params: {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  simulation?: SimulationResult | null;
}): Promise<DailyBriefingData> {
  const resp = await fetch('/api/ai/briefing', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!resp.ok) throw new Error('Briefing request failed');
  return resp.json();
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
