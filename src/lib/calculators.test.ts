import { describe, expect, it } from 'vitest';
import {
  calculateCpcbNaqi,
  calculateUsEpaAqiFromPm25,
  compareCommuteModes,
  findBestOutdoorWindows,
  runWhatIfSimulation,
} from './calculators';
import { buildDemoWinterSmogSnapshot } from '../data/demoScenario';
import type { SimulationInputs } from '../types/aerosaathi';

describe('CPCB NAQI deterministic calculation', () => {
  it('computes exact boundary values for PM2.5', () => {
    const good = calculateCpcbNaqi({ pm25: 30, pm10: 40, no2: 20, so2: 10, o3: 25, coMgM3: 0.5 });
    expect(good.aqi).toBe(50);
    expect(good.category).toBe('Good');

    const poor = calculateCpcbNaqi({ pm25: 105, pm10: 150, no2: 40, so2: 20, o3: 40, coMgM3: 1.0 });
    expect(poor.aqi).toBeGreaterThanOrEqual(201);
    expect(poor.aqi).toBeLessThanOrEqual(300);
    expect(poor.category).toBe('Poor');
    expect(poor.dominantPollutant).toBe('PM2.5');
  });

  it('uses max sub-index when PM10 dominates', () => {
    const res = calculateCpcbNaqi({ pm25: 50, pm10: 360, no2: 30, so2: 15, o3: 30, coMgM3: 0.8 });
    expect(res.dominantPollutant).toBe('PM10');
    expect(res.aqi).toBeGreaterThan(300);
    expect(res.category).toBe('Very Poor');
  });
});

describe('US EPA PM2.5 AQI calculation', () => {
  it('calculates US EPA AQI separately from CPCB without mixing scales', () => {
    const low = calculateUsEpaAqiFromPm25(9.0);
    expect(low.aqi).toBe(50);
    expect(low.category).toBe('Good');

    const high = calculateUsEpaAqiFromPm25(150.5);
    expect(high.aqi).toBeGreaterThan(200);
    expect(high.category).toBe('Very Unhealthy');
  });
});

describe('Best outdoor window finder', () => {
  it('identifies lowest 2-hour window in demo winter smog snapshot', () => {
    const demo = buildDemoWinterSmogSnapshot();
    const windows = findBestOutdoorWindows(demo.hourlyForecast);
    expect(windows.bestWindowAvgPm25).toBeLessThan(windows.peakAvoidMaxPm25);
    expect(windows.bestWindowLabel).toContain('13:00');
  });
});

describe('What-If Impact Lab simulator', () => {
  it('calculates deterministic CO2 savings and exposure trade-offs', () => {
    const demo = buildDemoWinterSmogSnapshot();
    const inputs: SimulationInputs = {
      travelDistanceKm: 12,
      baselineMode: 'private_car',
      alternativeMode: 'public_transit',
      departureHour: 8,
      outdoorHours: 1.5,
      exerciseMinutes: 20,
      ventilationSchedule: 'midday_window_only',
      hasHepaPurifier: true,
      participatingMembers: 1,
      carpoolOccupancy: 3,
    };

    const result = runWhatIfSimulation(inputs, demo.hourlyForecast);
    // Solo petrol car 24 km/day * 0.13 = 3.12 kg/day; Metro/Bus 24 km * 0.022 = 0.53 kg/day -> ~2.59 kg saved
    expect(result.baseline.dailyTransportCo2Kg).toBeCloseTo(3.12, 2);
    expect(result.alternative.dailyTransportCo2Kg).toBeCloseTo(0.53, 2);
    expect(result.deltas.co2AvoidedDailyKg).toBeCloseTo(2.59, 2);
    expect(result.deltas.exposureChangeUgH).toBeLessThan(0);
    expect(result.assumptions.length).toBeGreaterThanOrEqual(4);
  });

  it('warns when cycling is chosen during severe smog', () => {
    const demo = buildDemoWinterSmogSnapshot();
    const inputs: SimulationInputs = {
      travelDistanceKm: 10,
      baselineMode: 'private_car',
      alternativeMode: 'cycling',
      departureHour: 8,
      outdoorHours: 1.0,
      exerciseMinutes: 30,
      ventilationSchedule: 'midday_window_only',
      hasHepaPurifier: false,
      participatingMembers: 1,
      carpoolOccupancy: 3,
    };
    const result = runWhatIfSimulation(inputs, demo.hourlyForecast);
    expect(result.warnings.some((w) => w.includes('active outdoor commuting'))).toBe(true);
  });
});

describe('Clean Commute comparison', () => {
  it('ranks remote work lowest exposure and warns on walking/cycling in high AQI', () => {
    const rows = compareCommuteModes(10, 220, 376);
    const walking = rows.find((r) => r.mode === 'walking');
    const remote = rows.find((r) => r.mode === 'remote_work');
    expect(remote?.exposureProxyUgH).toBe(0);
    expect(walking?.severeSmogWarning).toBeDefined();
  });
});
