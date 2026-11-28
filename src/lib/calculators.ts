import type { CommuteComparisonRow, HourlyForecastPoint, SimulationInputs, SimulationResult, TransportMode, VentilationScheduleMode } from '../types/aerosaathi';
import { getCpcbCategory } from './aqi';
import { getPm25AtHour, getDaytimeAveragePm25 } from './forecast';
import { TRANSPORT_SPECS, getModeledIndoorRatio } from './transport';

// Stable public facade: consumers need not change when domain modules evolve.
export { CPCB_BREAKPOINTS, calculateCpcbNaqi, getCpcbCategory, calculateUsEpaAqiFromPm25, getUsEpaCategory } from './aqi';
export { findBestOutdoorWindows, getPm25AtHour, getDaytimeAveragePm25 } from './forecast';
export { TRANSPORT_SPECS, getModeledIndoorRatio } from './transport';
export type { TransportSpec } from './transport';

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
