import type { CpcbCategory, PollutantReadings, UsEpaCategory } from '../types/aerosaathi';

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

