export type AqiStandard = 'CPCB_NAQI' | 'US_EPA';

export type DataProvenance = 'live-modeled' | 'cached-modeled' | 'demo-scenario';

export type TransportMode =
  | 'walking'
  | 'cycling'
  | 'public_transit'
  | 'carpool'
  | 'private_car'
  | 'electric_vehicle'
  | 'remote_work';

export type AgeGroup = 'infant_child' | 'teen' | 'adult' | 'elderly';

export type SensitiveGroup =
  | 'asthma_respiratory'
  | 'pregnant'
  | 'cardiovascular'
  | 'outdoor_worker'
  | 'none';

export type VentilationCondition = 'natural_windows' | 'exhaust_fan' | 'sealed_ac';
export type CookingHabit = 'lpg_png' | 'induction_electric' | 'solid_biomass';
export type AppLanguage = 'en' | 'hi';

export interface FamilyMemberProfile {
  id: string;
  label: string;
  ageGroup: AgeGroup;
  sensitivity: SensitiveGroup;
}

export interface UserProfile {
  city: string;
  regionLabel: string;
  latitude: number;
  longitude: number;
  householdSize: number;
  ageGroups: AgeGroup[];
  sensitiveGroups: SensitiveGroup[];
  familyMembers: FamilyMemberProfile[];
  workSchoolStart: string; // HH:mm
  workSchoolEnd: string;   // HH:mm
  commuteDistanceKm: number; // one-way
  preferredTransport: TransportMode;
  ventilationType: VentilationCondition;
  cookingHabit: CookingHabit;
  hasAirPurifier: boolean;
  purifierCount: number;
  monthlyBudgetINR: number;
  language: AppLanguage;
  onboardingComplete: boolean;
  isDemoHousehold: boolean;
}

export type CpcbCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderately Polluted'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export type UsEpaCategory =
  | 'Good'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

export interface PollutantReadings {
  pm25: number;       // ug/m3
  pm10: number;       // ug/m3
  no2: number | null; // ug/m3
  so2: number | null; // ug/m3
  o3: number | null;  // ug/m3
  coMgM3: number | null; // mg/m3 (converted from ug/m3 / 1000)
}

export interface HourlyForecastPoint {
  time: string;       // ISO timestamp
  hourLabel: string;  // e.g. "07:00"
  hourOfDay: number;  // 0-23
  pm25: number;
  pm10: number;
  no2: number | null;
  o3: number | null;
  cpcbAqi: number;
  usAqi: number;
  uncertaintyPct: number; // forecast uncertainty band (+/- %)
}

export interface AirQualitySnapshot {
  locationName: string;
  country: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  fetchedAt: string;
  provenance: DataProvenance;
  providerLabel: string;
  demoScenarioTitle?: string;
  pollutants: PollutantReadings;
  weather: {
    temperatureC: number;
    humidityPct: number;
    windSpeedKmh: number;
    conditionLabel: string;
  };
  cpcb: {
    aqi: number;
    category: CpcbCategory;
    dominantPollutant: string;
    subIndices: Record<string, number>;
    regulatoryNote: string;
  };
  usEpa: {
    aqi: number;
    category: UsEpaCategory;
    note: string;
  };
  hourlyForecast: HourlyForecastPoint[];
  recommendedWindows: {
    bestWindowLabel: string;
    bestWindowAvgPm25: number;
    peakAvoidLabel: string;
    peakAvoidMaxPm25: number;
  };
}

export type RoutineCategory =
  | 'morning'
  | 'exercise'
  | 'school_commute'
  | 'work_commute'
  | 'household_chores'
  | 'indoor_ventilation'
  | 'shopping'
  | 'evening_activities'
  | 'sleep_prep';

export interface RoutineSlot {
  id: RoutineCategory;
  title: string;
  originalTime: string;
  originalActivity: string;
  optimizedTime: string;
  optimizedActivity: string;
  whatToDo: string;
  whyRelevant: string;
  alternative: string;
  impactDomain: 'personal_exposure' | 'emissions' | 'both';
  expectedBenefit: string;
  uncertaintyAndSafety: string;
}

export interface DailyRoutinePlan {
  aiMode: 'gemini-live' | 'rule-based-demo';
  modelLabel: string;
  generatedAt: string;
  headline: string;
  summary: string;
  slots: RoutineSlot[];
  safetyDisclaimer: string;
}

export type VentilationScheduleMode =
  | 'always_open'
  | 'midday_window_only'
  | 'closed_sealed';

export interface SimulationInputs {
  travelDistanceKm: number; // one-way daily commute distance
  baselineMode: TransportMode;
  alternativeMode: TransportMode;
  departureHour: number; // 0-23
  outdoorHours: number;
  exerciseMinutes: number;
  ventilationSchedule: VentilationScheduleMode;
  hasHepaPurifier: boolean;
  participatingMembers: number;
  carpoolOccupancy: number;
}

export interface ScenarioMetrics {
  outdoorExposureProxyUgH: number;
  indoorModeledExposureProxyUgH: number;
  totalExposureProxyUgH: number;
  dailyTransportCo2Kg: number;
  monthlyTransportCo2Kg: number;
  annualTransportCo2Kg: number;
  dailyCommuteCostINR: number;
  monthlyCommuteCostINR: number;
  dailyCommuteTimeMin: number;
}

export interface SimulationResult {
  inputs: SimulationInputs;
  commuteHourPm25: number;
  daytimeAvgPm25: number;
  baseline: ScenarioMetrics;
  alternative: ScenarioMetrics;
  deltas: {
    exposureChangeUgH: number;
    exposureChangePct: number;
    co2AvoidedDailyKg: number;
    co2AvoidedMonthlyKg: number;
    co2AvoidedAnnualKg: number;
    costDiffMonthlyINR: number;
    timeDiffMinPerDay: number;
    practicalityScore: number; // 0-100
    practicalityLabel: 'High' | 'Moderate' | 'Challenging';
  };
  warnings: string[];
  assumptions: string[];
}

export interface CommuteComparisonRow {
  mode: TransportMode;
  label: string;
  dailyCo2Kg: number;
  monthlyCo2Kg: number;
  dailyCostINR: number;
  dailyTimeMin: number;
  exposureProxyUgH: number;
  exposureTier: 'Low' | 'Moderate' | 'High' | 'Very High';
  practicalityScore: number;
  tradeOffNote: string;
  severeSmogWarning?: string;
}

export interface IndoorCoachAction {
  id: string;
  title: string;
  tier: 'zero_cost' | 'low_cost' | 'long_term';
  estimatedCostINR: string;
  reasoning: string;
  ventilationTradeOff: string;
  steps: string[];
  avoidNote?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  aiMode?: 'gemini-live' | 'rule-based-demo';
  groundedMetrics?: {
    label: string;
    value: string;
  }[];
  safetyNote?: string;
}

export interface CommunityState {
  completedActionIds: string[];
  carpoolDaysPerWeek: number;
  noIdlingCommitted: boolean;
  cleanCookingCommitted: boolean;
  personalDailyCo2SavedKg: number;
  customGoalText: string;
  lastUpdated: string;
}

export interface DailyBriefingData {
  aiMode: 'gemini-live' | 'rule-based-demo';
  generatedAt: string;
  headline: string;
  conditionsSummary: string;
  keyConcern: string;
  activityChanges: string[];
  familyPrecautions: string[];
  threePracticalActions: string[];
  commuteRecommendation: string;
  potentialBenefits: string;
}

export type AppSection =
  | 'dashboard'
  | 'planner'
  | 'simulator'
  | 'family'
  | 'indoor'
  | 'commute'
  | 'assistant'
  | 'community'
  | 'methodology';
