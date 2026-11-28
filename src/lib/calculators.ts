import type {
  CommuteComparisonRow,
  CpcbCategory,
  HourlyForecastPoint,
  PollutantReadings,
  SimulationInputs,
  SimulationResult,
  TransportMode,
  UsEpaCategory,
  VentilationScheduleMode,
} from '../types/aerosaathi';

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

/**
 * Official CPCB National Air Quality Index (NAQI) breakpoints.
 * Units: PM2.5, PM10, NO2, O3, SO2 in ug/m3; CO in mg/m3.
 */
export const CPCB_BREAKPOINTS: Record<'pm25' | 'pm10' | 'no2' | 'o3' | 'coMgM3' | 'so2', Breakpoint[]> = {
  pm25: [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 30.0001, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 60.0001, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 90.0001, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 120.0001, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 250.0001, cHigh: 500, iLow: 401, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 50.0001, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 100.0001, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 250.0001, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 350.0001, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 430.0001, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 40.0001, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 80.0001, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 180.0001, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 280.0001, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 400.0001, cHigh: 800, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 50.0001, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 100.0001, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 168.0001, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 208.0001, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 748.0001, cHigh: 1200, iLow: 401, iHigh: 500 },
  ],
  coMgM3: [
    { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.0001, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.0001, cHigh: 10.0, iLow: 101, iHigh: 200 },
    { cLow: 10.0001, cHigh: 17.0, iLow: 201, iHigh: 300 },
    { cLow: 17.0001, cHigh: 34.0, iLow: 301, iHigh: 400 },
    { cLow: 34.0001, cHigh: 60.0, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 40.0001, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 80.0001, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 380.0001, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 800.0001, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1600.0001, cHigh: 2400, iLow: 401, iHigh: 500 },
  ],
};

function interpolateBreakpoint(concentration: number, breakpoints: Breakpoint[]): number {
  const c = Math.max(0, concentration);
  for (const bp of breakpoints) {
    if (c <= bp.cHigh) {
      const spanC = bp.cHigh - bp.cLow;
      if (spanC <= 0) return bp.iLow;
      const ratio = (c - bp.cLow) / spanC;
      return Math.round(bp.iLow + ratio * (bp.iHigh - bp.iLow));
    }
  }
  return 500;
}

export function getCpcbCategory(aqi: number): CpcbCategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderately Polluted';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
}

export function calculateCpcbNaqi(pollutants: PollutantReadings): {
  aqi: number;
  category: CpcbCategory;
  dominantPollutant: string;
  subIndices: Record<string, number>;
} {
  const subIndices: Record<string, number> = {
    PM25: interpolateBreakpoint(pollutants.pm25, CPCB_BREAKPOINTS.pm25),
    PM10: interpolateBreakpoint(pollutants.pm10, CPCB_BREAKPOINTS.pm10),
  };

  if (pollutants.no2 !== null && Number.isFinite(pollutants.no2)) {
    subIndices.NO2 = interpolateBreakpoint(pollutants.no2, CPCB_BREAKPOINTS.no2);
  }
  if (pollutants.o3 !== null && Number.isFinite(pollutants.o3)) {
    subIndices.O3 = interpolateBreakpoint(pollutants.o3, CPCB_BREAKPOINTS.o3);
  }
  if (pollutants.coMgM3 !== null && Number.isFinite(pollutants.coMgM3)) {
    subIndices.CO = interpolateBreakpoint(pollutants.coMgM3, CPCB_BREAKPOINTS.coMgM3);
  }
  if (pollutants.so2 !== null && Number.isFinite(pollutants.so2)) {
    subIndices.SO2 = interpolateBreakpoint(pollutants.so2, CPCB_BREAKPOINTS.so2);
  }

  let dominantPollutant = 'PM2.5';
  let maxAqi = 0;

  const displayNames: Record<string, string> = {
    PM25: 'PM2.5',
    PM10: 'PM10',
    NO2: 'NO₂',
    O3: 'O₃',
    CO: 'CO',
    SO2: 'SO₂',
  };

  for (const [key, val] of Object.entries(subIndices)) {
    if (val >= maxAqi) {
      maxAqi = val;
      dominantPollutant = displayNames[key] || key;
    }
  }

  return {
    aqi: maxAqi,
    category: getCpcbCategory(maxAqi),
    dominantPollutant,
    subIndices,
  };
}

/**
 * US EPA 2024 Revised PM2.5 AQI Breakpoints (ug/m3 -> AQI 0-500).
 * Source: https://aqs.epa.gov/aqsweb/documents/codetables/aqi_breakpoints.html
 * The app caps display at 500; hourly modeled inputs are not official daily AQI.
 */
const US_EPA_PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 500 },
];

export function getUsEpaCategory(aqi: number): UsEpaCategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

export function calculateUsEpaAqiFromPm25(pm25: number): {
  aqi: number;
  category: UsEpaCategory;
} {
  const truncated = Math.floor(Math.max(0, pm25) * 10) / 10;
  const aqi = interpolateBreakpoint(truncated, US_EPA_PM25_BREAKPOINTS);
  return {
    aqi,
    category: getUsEpaCategory(aqi),
  };
}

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

/**
 * Documented transport emission factors (kg CO2 per passenger-km)
 * Sources: India GHG Program (WRI India / TERI / CII) & UK DEFRA conversion benchmarks.
 */
export interface TransportSpec {
  label: string;
  /** Vehicle emission factor in kg CO2 per vehicle-km (or passenger-km if occupancyFixed) */
  kgCo2PerPkm: number;
  /** Whether occupancy divides the factor (carpool) */
  usesOccupancyDivision?: boolean;
  /** Indicative urban India cost in INR per km */
  inrPerKm: number;
  /** Typical urban average speed in km/h */
  speedKmh: number;
  /** Relative personal exposure multiplier vs ambient street concentration */
  exposureMultiplier: number;
  /** Physical exertion ventilation rate factor (proxy for outdoor activity intensity) */
  exertionFactor: number;
  /** Short documented basis */
  sourceNote: string;
}

export const TRANSPORT_SPECS: Record<TransportMode, TransportSpec> = {
  walking: {
    label: 'Walking',
    kgCo2PerPkm: 0,
    inrPerKm: 0,
    speedKmh: 4.5,
    exposureMultiplier: 1.15,
    exertionFactor: 1.5,
    sourceNote: 'Zero tailpipe CO2; roadside pedestrian PM2.5 + mild exertion proxy.',
  },
  cycling: {
    label: 'Cycling',
    kgCo2PerPkm: 0,
    inrPerKm: 0.5,
    speedKmh: 14,
    exposureMultiplier: 1.25,
    exertionFactor: 2.1,
    sourceNote: 'Zero tailpipe CO2; elevated ventilation rate proxy in ambient smog.',
  },
  public_transit: {
    label: 'Metro / Electric & CNG Bus',
    kgCo2PerPkm: 0.022,
    inrPerKm: 2.5,
    speedKmh: 24,
    exposureMultiplier: 0.65,
    exertionFactor: 1.0,
    sourceNote: 'Blended India Metro (~0.028 kg/pkm) & Intra-city Bus (~0.0151 kg/pkm, WRI India).',
  },
  carpool: {
    label: 'Carpool (Shared Petrol Car)',
    kgCo2PerPkm: 0.13,
    usesOccupancyDivision: true,
    inrPerKm: 4.5,
    speedKmh: 22,
    exposureMultiplier: 0.55,
    exertionFactor: 1.0,
    sourceNote: 'WRI India passenger car (~0.130 kg CO2/vkm) divided by shared occupancy.',
  },
  private_car: {
    label: 'Private Petrol Car (Solo)',
    kgCo2PerPkm: 0.13,
    inrPerKm: 10.5,
    speedKmh: 23,
    exposureMultiplier: 0.55,
    exertionFactor: 1.0,
    sourceNote: 'WRI India medium petrol car (~0.130 kg CO2/km) at 1 occupant; cabin AC filtration proxy.',
  },
  electric_vehicle: {
    label: 'Electric 2W / EV Cab',
    kgCo2PerPkm: 0.028,
    inrPerKm: 3.5,
    speedKmh: 25,
    exposureMultiplier: 0.78,
    exertionFactor: 1.0,
    sourceNote: 'Grid-charged EV lifecycle estimate (~0.028 kg CO2e/pkm under Indian grid mix).',
  },
  remote_work: {
    label: 'Work / Study from Home',
    kgCo2PerPkm: 0,
    inrPerKm: 0,
    speedKmh: 0,
    exposureMultiplier: 0,
    exertionFactor: 1.0,
    sourceNote: 'Eliminates commute emissions and roadside exposure.',
  },
};

/**
 * Modeled indoor infiltration ratio (NOT measured indoor PM2.5).
 * Explicitly disclosed in UI & methodology panel.
 */
export function getModeledIndoorRatio(
  ventilation: VentilationScheduleMode,
  hasHepaPurifier: boolean
): number {
  const baseByVentilation: Record<VentilationScheduleMode, number> = {
    always_open: 0.72,
    midday_window_only: 0.45,
    closed_sealed: 0.34,
  };
  const base = baseByVentilation[ventilation];
  return hasHepaPurifier ? Math.round(base * 0.42 * 100) / 100 : base;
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

function computeModeMetrics(params: {
  distanceOneWayKm: number;
  mode: TransportMode;
  commutePm25: number;
  daytimeAvgPm25: number;
  outdoorHours: number;
  exerciseMinutes: number;
  ventilation: VentilationScheduleMode;
  hasHepaPurifier: boolean;
  carpoolOccupancy: number;
  participatingMembers: number;
}) {
  const spec = TRANSPORT_SPECS[params.mode];
  const roundTripKm = params.mode === 'remote_work' ? 0 : params.distanceOneWayKm * 2;
  const commuteTimeHours =
    params.mode === 'remote_work' || spec.speedKmh === 0 ? 0 : roundTripKm / spec.speedKmh;
  const dailyCommuteTimeMin = Math.round(commuteTimeHours * 60);

  const occupancy = params.mode === 'carpool' ? Math.max(2, params.carpoolOccupancy) : 1;
  const effectiveFactor = spec.usesOccupancyDivision
    ? spec.kgCo2PerPkm / occupancy
    : spec.kgCo2PerPkm;

  const dailyCo2PerMember = roundTripKm * effectiveFactor;
  const dailyTransportCo2Kg = round(dailyCo2PerMember * params.participatingMembers, 2);
  const monthlyTransportCo2Kg = round(dailyTransportCo2Kg * 22, 1);
  const annualTransportCo2Kg = round(dailyTransportCo2Kg * 260, 1);

  const costPerMemberDay =
    params.mode === 'carpool'
      ? (roundTripKm * TRANSPORT_SPECS.private_car.inrPerKm) / occupancy
      : roundTripKm * spec.inrPerKm;
  const dailyCommuteCostINR = round(costPerMemberDay * params.participatingMembers, 0);
  const monthlyCommuteCostINR = round(dailyCommuteCostINR * 22, 0);

  // Simplified concentration-time exposure proxy (ug·h/m3)
  const commuteExposureProxy =
    params.commutePm25 * spec.exposureMultiplier * spec.exertionFactor * commuteTimeHours;
  const exerciseHours = params.exerciseMinutes / 60;
  const generalOutdoorHours = Math.max(0, params.outdoorHours - exerciseHours);
  const outdoorActivityProxy =
    params.daytimeAvgPm25 * generalOutdoorHours + params.daytimeAvgPm25 * 1.8 * exerciseHours;

  const outdoorExposureProxyUgH = round(commuteExposureProxy + outdoorActivityProxy, 1);

  const wakingHours = 16;
  const indoorHours = Math.max(2, wakingHours - params.outdoorHours - commuteTimeHours);
  const indoorRatio = getModeledIndoorRatio(params.ventilation, params.hasHepaPurifier);
  const indoorModeledExposureProxyUgH = round(
    params.daytimeAvgPm25 * indoorRatio * indoorHours,
    1
  );

  return {
    outdoorExposureProxyUgH,
    indoorModeledExposureProxyUgH,
    totalExposureProxyUgH: round(outdoorExposureProxyUgH + indoorModeledExposureProxyUgH, 1),
    dailyTransportCo2Kg,
    monthlyTransportCo2Kg,
    annualTransportCo2Kg,
    dailyCommuteCostINR,
    monthlyCommuteCostINR,
    dailyCommuteTimeMin,
  };
}

function round(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function runWhatIfSimulation(
  inputs: SimulationInputs,
  hourlyForecast: HourlyForecastPoint[]
): SimulationResult {
  const commuteHourPm25 = getPm25AtHour(hourlyForecast, inputs.departureHour);
  const daytimeAvgPm25 = getDaytimeAveragePm25(hourlyForecast);

  // Baseline assumes unoptimized morning peak or user baseline mode, default ventilation always_open if comparing
  const baseline = computeModeMetrics({
    distanceOneWayKm: inputs.travelDistanceKm,
    mode: inputs.baselineMode,
    commutePm25: Math.max(commuteHourPm25, daytimeAvgPm25),
    daytimeAvgPm25,
    outdoorHours: inputs.outdoorHours,
    exerciseMinutes: inputs.exerciseMinutes,
    ventilation: 'always_open',
    hasHepaPurifier: false,
    carpoolOccupancy: inputs.carpoolOccupancy,
    participatingMembers: inputs.participatingMembers,
  });

  // Alternative uses user's chosen alternative transport, cleaner ventilation schedule, & optional HEPA
  const altOutdoorHours =
    inputs.alternativeMode === 'remote_work'
      ? Math.max(0.25, inputs.outdoorHours * 0.5)
      : inputs.outdoorHours;

  const alternative = computeModeMetrics({
    distanceOneWayKm: inputs.travelDistanceKm,
    mode: inputs.alternativeMode,
    commutePm25: commuteHourPm25,
    daytimeAvgPm25,
    outdoorHours: altOutdoorHours,
    exerciseMinutes: inputs.exerciseMinutes,
    ventilation: inputs.ventilationSchedule,
    hasHepaPurifier: inputs.hasHepaPurifier,
    carpoolOccupancy: inputs.carpoolOccupancy,
    participatingMembers: inputs.participatingMembers,
  });

  const exposureChangeUgH = round(
    alternative.totalExposureProxyUgH - baseline.totalExposureProxyUgH,
    1
  );
  const exposureChangePct =
    baseline.totalExposureProxyUgH > 0
      ? round((exposureChangeUgH / baseline.totalExposureProxyUgH) * 100, 1)
      : 0;

  const co2AvoidedDailyKg = round(
    baseline.dailyTransportCo2Kg - alternative.dailyTransportCo2Kg,
    2
  );
  const co2AvoidedMonthlyKg = round(
    baseline.monthlyTransportCo2Kg - alternative.monthlyTransportCo2Kg,
    1
  );
  const co2AvoidedAnnualKg = round(
    baseline.annualTransportCo2Kg - alternative.annualTransportCo2Kg,
    1
  );

  const costDiffMonthlyINR = round(
    alternative.monthlyCommuteCostINR - baseline.monthlyCommuteCostINR,
    0
  );
  const timeDiffMinPerDay =
    alternative.dailyCommuteTimeMin - baseline.dailyCommuteTimeMin;

  // Practicality score (0-100) based on distance feasibility, air pollution safety, and time trade-off
  let practicality = 86;
  if (inputs.alternativeMode === 'walking' && inputs.travelDistanceKm > 3) practicality -= 45;
  if (inputs.alternativeMode === 'cycling' && inputs.travelDistanceKm > 10) practicality -= 25;
  if (
    (inputs.alternativeMode === 'walking' || inputs.alternativeMode === 'cycling') &&
    commuteHourPm25 > 120
  ) {
    practicality -= 35;
  }
  if (timeDiffMinPerDay > 25) practicality -= 15;
  if (inputs.hasHepaPurifier) practicality -= 4; // upfront filter cost factor
  const practicalityScore = Math.max(15, Math.min(98, practicality));
  const practicalityLabel =
    practicalityScore >= 75 ? 'High' : practicalityScore >= 50 ? 'Moderate' : 'Challenging';

  const warnings: string[] = [];
  if (
    (inputs.alternativeMode === 'walking' || inputs.alternativeMode === 'cycling') &&
    commuteHourPm25 > 90
  ) {
    warnings.push(
      `At ${Math.round(commuteHourPm25)} µg/m³ PM2.5, active outdoor commuting (walking/cycling) raises breathing rate and increases personal PM2.5 exposure proxy despite zero CO₂ emissions. Consider metro, enclosed carpool, or shifting departure time.`
    );
  }
  if (inputs.exerciseMinutes > 20 && daytimeAvgPm25 > 120) {
    warnings.push(
      'During Very Poor or Severe PM2.5 (>120 µg/m³), vigorous outdoor exercise increases inhaled particulate load. Shift workouts indoors.'
    );
  }
  if (inputs.ventilationSchedule === 'closed_sealed') {
    warnings.push(
      'Keeping windows continuously sealed lowers outdoor PM2.5 infiltration, but can elevate indoor CO₂ and cooking pollutants. Assess indoor and outdoor conditions before ventilating; even the lowest-pollution window can be unhealthy. Maintain necessary ventilation and use appropriate kitchen exhaust.'
    );
  }

  const assumptions = [
    'Outdoor exposure proxy = Σ (ambient PM2.5 µg/m³ × transport/exertion multiplier × duration hours) in µg·h/m³. This is NOT a clinical estimate of inhaled or lung-deposited dose.',
    `Modeled indoor ratio assumes ${Math.round(getModeledIndoorRatio(inputs.ventilationSchedule, inputs.hasHepaPurifier) * 100)}% of ambient PM2.5 under "${inputs.ventilationSchedule.replace(/_/g, ' ')}"${inputs.hasHepaPurifier ? ' + HEPA purifier' : ''} (modeled assumption, not measured indoor air).`,
    'Transport CO₂ uses India GHG Program (WRI India) & DEFRA per-km factors; monthly = 22 commute days, annual = 260 commute days.',
    'Individual transport CO₂ savings reduce greenhouse gas emissions and marginal local tailpipe output, and do NOT produce an equivalent 1:1 drop in citywide AQI.',
  ];

  return {
    inputs,
    commuteHourPm25,
    daytimeAvgPm25,
    baseline,
    alternative,
    deltas: {
      exposureChangeUgH,
      exposureChangePct,
      co2AvoidedDailyKg,
      co2AvoidedMonthlyKg,
      co2AvoidedAnnualKg,
      costDiffMonthlyINR,
      timeDiffMinPerDay,
      practicalityScore,
      practicalityLabel,
    },
    warnings,
    assumptions,
  };
}

export function compareCommuteModes(
  distanceOneWayKm: number,
  commutePm25: number,
  cpcbAqi: number
): CommuteComparisonRow[] {
  const modes: TransportMode[] = [
    'remote_work',
    'public_transit',
    'carpool',
    'electric_vehicle',
    'private_car',
    'cycling',
    'walking',
  ];

  return modes.map((mode) => {
    const spec = TRANSPORT_SPECS[mode];
    const metrics = computeModeMetrics({
      distanceOneWayKm,
      mode,
      commutePm25,
      daytimeAvgPm25: commutePm25,
      outdoorHours: 0.5,
      exerciseMinutes: 0,
      ventilation: 'midday_window_only',
      hasHepaPurifier: false,
      carpoolOccupancy: 3,
      participatingMembers: 1,
    });

    const roundTrip = mode === 'remote_work' ? 0 : distanceOneWayKm * 2;
    const commuteHours = spec.speedKmh > 0 ? roundTrip / spec.speedKmh : 0;
    const commuteExposure = round(
      commutePm25 * spec.exposureMultiplier * spec.exertionFactor * commuteHours,
      1
    );

    let exposureTier: CommuteComparisonRow['exposureTier'] = 'Low';
    if (commuteExposure > 180) exposureTier = 'Very High';
    else if (commuteExposure > 90) exposureTier = 'High';
    else if (commuteExposure > 35) exposureTier = 'Moderate';

    let practicalityScore = 82;
    if (mode === 'walking' && distanceOneWayKm > 3) practicalityScore = 25;
    else if (mode === 'cycling' && distanceOneWayKm > 12) practicalityScore = 40;
    else if (mode === 'remote_work') practicalityScore = 70;
    else if (mode === 'public_transit') practicalityScore = 88;
    else if (mode === 'carpool') practicalityScore = 80;

    if ((mode === 'walking' || mode === 'cycling') && cpcbAqi > 250) {
      practicalityScore = Math.min(practicalityScore, 30);
    }

    let severeSmogWarning: string | undefined;
    if ((mode === 'walking' || mode === 'cycling') && cpcbAqi > 200) {
      severeSmogWarning = `Not advised during CPCB AQI ${cpcbAqi} (${getCpcbCategory(cpcbAqi)}): high breathing rate increases particulate exposure despite zero CO₂.`;
    }

    const tradeOffNotes: Record<TransportMode, string> = {
      remote_work: 'Lowest exposure and zero commute emissions; depends on job flexibility.',
      public_transit: 'Very low CO₂ per passenger-km and enclosed metro/bus cabins cut exposure vs open roads.',
      carpool: 'Cuts per-person car emissions by ~67% at 3 riders with enclosed cabin protection.',
      electric_vehicle: 'Low CO₂ and zero tailpipe exhaust; enclosed EV cab lowers exposure more than open 2-wheeler.',
      private_car: 'Lower short-trip cabin exposure with recirculate AC, but highest per-person CO₂ and fuel cost.',
      cycling: 'Zero tailpipe CO₂ and healthy on clean days, but high exposure risk during winter smog.',
      walking: 'Zero emissions and zero cost; best kept short and off main arterial roads during high AQI.',
    };

    return {
      mode,
      label: spec.label,
      dailyCo2Kg: metrics.dailyTransportCo2Kg,
      monthlyCo2Kg: metrics.monthlyTransportCo2Kg,
      dailyCostINR: metrics.dailyCommuteCostINR,
      dailyTimeMin: metrics.dailyCommuteTimeMin,
      exposureProxyUgH: commuteExposure,
      exposureTier,
      practicalityScore,
      tradeOffNote: tradeOffNotes[mode],
      severeSmogWarning,
    };
  });
}
