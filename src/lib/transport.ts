import type { TransportMode, VentilationScheduleMode } from '../types/aerosaathi';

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

