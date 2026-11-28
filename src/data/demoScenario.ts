import type { AirQualitySnapshot, HourlyForecastPoint, IndoorCoachAction, UserProfile } from '../types/aerosaathi';
import { calculateCpcbNaqi, calculateUsEpaAqiFromPm25, findBestOutdoorWindows } from '../lib/calculators';

export const DEMO_HOUSEHOLD_PROFILE: UserProfile = {
  city: 'New Delhi',
  regionLabel: 'South-West Delhi (Demo Household)',
  latitude: 28.6139,
  longitude: 77.209,
  householdSize: 4,
  ageGroups: ['infant_child', 'adult', 'elderly'],
  sensitiveGroups: ['asthma_respiratory'],
  familyMembers: [
    { id: 'fm-1', label: 'School Child (Age 8)', ageGroup: 'infant_child', sensitivity: 'asthma_respiratory' },
    { id: 'fm-2', label: 'Grandparent (Age 68)', ageGroup: 'elderly', sensitivity: 'cardiovascular' },
    { id: 'fm-3', label: 'Commuting Parent', ageGroup: 'adult', sensitivity: 'none' },
    { id: 'fm-4', label: 'Home-based Parent', ageGroup: 'adult', sensitivity: 'none' },
  ],
  workSchoolStart: '08:00',
  workSchoolEnd: '17:30',
  commuteDistanceKm: 12,
  preferredTransport: 'private_car',
  ventilationType: 'natural_windows',
  cookingHabit: 'lpg_png',
  hasAirPurifier: false,
  purifierCount: 0,
  monthlyBudgetINR: 3500,
  language: 'en',
  onboardingComplete: true,
  isDemoHousehold: true,
};

export interface PresetCity {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  note: string;
}

export const PRESET_CITIES: PresetCity[] = [
  { name: 'New Delhi', country: 'India', latitude: 28.6139, longitude: 77.209, note: 'Winter smog hotspot' },
  { name: 'Gurugram', country: 'India', latitude: 28.4595, longitude: 77.0266, note: 'NCR commuter belt' },
  { name: 'Lucknow', country: 'India', latitude: 26.8467, longitude: 80.9462, note: 'Indo-Gangetic plain' },
  { name: 'Mumbai', country: 'India', latitude: 19.076, longitude: 72.8777, note: 'Coastal urban' },
  { name: 'Bengaluru', country: 'India', latitude: 12.9716, longitude: 77.5946, note: 'Moderate urban traffic' },
  { name: 'London', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276, note: 'Global benchmark' },
];

/**
 * Generates a realistic, explicitly labeled Winter Smog Demonstration Scenario
 * reflecting typical North Indian November/December diurnal boundary-layer inversion
 * (high overnight/morning trapping, partial midday solar dispersion, evening spike).
 */
export function buildDemoWinterSmogSnapshot(): AirQualitySnapshot {
  const now = new Date();
  const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

  // Typical winter inversion PM2.5 diurnal profile (ug/m3)
  const diurnalPm25 = [
    248, 255, 260, 265, 272, 285, 298, 290, 268, 232, 195, 162,
    142, 134, 138, 152, 178, 210, 240, 258, 270, 276, 268, 254,
  ];

  const hourlyForecast: HourlyForecastPoint[] = [];
  for (let offset = 0; offset < 48; offset++) {
    const h = offset % 24;
    const dayScale = offset >= 24 ? 0.94 : 1.0;
    const pm25 = Math.round(diurnalPm25[h] * dayScale);
    const pm10 = Math.round(pm25 * 1.48);
    const no2 = Math.round(48 + (h >= 7 && h <= 10 ? 34 : h >= 18 && h <= 22 ? 38 : 12));
    const o3 = Math.round(h >= 11 && h <= 16 ? 58 : 22);
    const cpcb = calculateCpcbNaqi({ pm25, pm10, no2, o3, so2: 18, coMgM3: 1.9 });
    const us = calculateUsEpaAqiFromPm25(pm25);
    const pointTime = new Date(baseDate.getTime() + offset * 3600_000);
    const uncertaintyPct = offset < 6 ? 10 : offset < 24 ? 18 : 28;

    hourlyForecast.push({
      time: pointTime.toISOString(),
      hourLabel: `${String(h).padStart(2, '0')}:00`,
      hourOfDay: h,
      pm25,
      pm10,
      no2,
      o3,
      cpcbAqi: cpcb.aqi,
      usAqi: us.aqi,
      uncertaintyPct,
    });
  }

  const currentHour = now.getHours();
  const currentPoint = hourlyForecast[currentHour] ?? hourlyForecast[7];
  const currentPollutants = {
    pm25: currentPoint.pm25,
    pm10: currentPoint.pm10,
    no2: currentPoint.no2,
    so2: 18,
    o3: currentPoint.o3,
    coMgM3: 1.9,
  };

  const cpcb = calculateCpcbNaqi(currentPollutants);
  const usEpa = calculateUsEpaAqiFromPm25(currentPollutants.pm25);
  const recommendedWindows = findBestOutdoorWindows(hourlyForecast);

  return {
    locationName: 'New Delhi (Demo Winter Smog Scenario)',
    country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timestamp: now.toISOString(),
    fetchedAt: now.toISOString(),
    provenance: 'demo-scenario',
    providerLabel: 'Explicit Demonstration Dataset (North India Severe Winter Inversion)',
    demoScenarioTitle: 'Delhi Severe Winter Smog Demo — November Inversion Profile',
    pollutants: currentPollutants,
    weather: {
      temperatureC: 14.2,
      humidityPct: 78,
      windSpeedKmh: 4.5,
      conditionLabel: 'Dense morning haze, low wind dispersion',
    },
    cpcb: {
      ...cpcb,
      regulatoryNote:
        'Computed via CPCB NAQI linear breakpoints (shown as hourly scenario equivalent; official daily NAQI uses 24h rolling averages).',
    },
    usEpa: {
      ...usEpa,
      note: 'US EPA PM2.5 breakpoints (2024), applied to modeled hourly demo values and capped at 500 for display; not official daily AQI.',
    },
    hourlyForecast,
    recommendedWindows,
  };
}

export const INDOOR_COACH_LIBRARY: IndoorCoachAction[] = [
  {
    id: 'indoor-vent-timing',
    title: 'Timed Midday Cross-Ventilation Only',
    tier: 'zero_cost',
    estimatedCostINR: '₹0',
    reasoning:
      'Winter temperature inversions trap PM2.5 near ground level overnight and during 06:00–10:00. Opening windows during midday solar warming (typically 13:00–15:30) refreshes stale indoor CO₂ when outdoor PM2.5 dips.',
    ventilationTradeOff:
      'Balances preventing outdoor smog infiltration against indoor CO₂ buildup during long sealed hours.',
    steps: [
      'Keep external windows closed from 20:00 through 11:30 when ambient PM2.5 peaks.',
      'Open opposite windows for 20–30 minutes during the cleanest forecast window shown on the dashboard.',
      'Close windows before evening traffic & inversion sets in (~17:00).',
    ],
  },
  {
    id: 'indoor-kitchen-exhaust',
    title: 'Active Kitchen Exhaust + Lid-On Cooking',
    tier: 'zero_cost',
    estimatedCostINR: '₹0',
    reasoning:
      'Frying, tadka/tempering, and open gas combustion generate sharp indoor PM2.5 and NO₂ spikes inside kitchens that can exceed outdoor levels for 1–2 hours.',
    ventilationTradeOff:
      'Running a chimney/exhaust fan creates brief negative pressure; crack only the kitchen utility window slightly while cooking, then shut it immediately afterward.',
    steps: [
      'Turn on the kitchen chimney or exhaust fan 2 minutes before lighting the stove.',
      'Use pot lids while boiling or simmering to reduce aerosolized cooking droplets.',
      'Keep the exhaust running 10 minutes after turning off the burner.',
    ],
  },
  {
    id: 'indoor-wet-mopping',
    title: 'Wet Mopping & Damp Dusting (Stop Dry Sweeping)',
    tier: 'zero_cost',
    estimatedCostINR: '₹0',
    reasoning:
      'Dry brooming resuspends settled coarse (PM10) and fine dust back into breathing height for hours. Damp microfiber wiping traps settled particulates.',
    ventilationTradeOff:
      'Avoid excessive indoor humidity (>65%) in poorly ventilated rooms to prevent mold growth.',
    steps: [
      'Replace morning dry sweeping with a damp microfiber mop or wet cloth.',
      'Wipe window sills, fans, and children’s play surfaces with a slightly damp cloth.',
      'Avoid scented chemical floor sprays that add volatile organic compounds (VOCs).',
    ],
  },
  {
    id: 'indoor-stop-combustion',
    title: 'Eliminate Incense, Mosquito Coils & Indoor Smoke',
    tier: 'zero_cost',
    estimatedCostINR: '₹0',
    reasoning:
      'A single burning mosquito coil or heavy incense stick in a closed winter room emits concentrated fine particulate matter and PAHs.',
    ventilationTradeOff:
      'Cutting indoor combustion removes the primary indoor particle source so keeping windows closed actually works.',
    steps: [
      'Switch from burning mosquito coils to window mesh screens or electric liquid vaporizers with ventilation.',
      'Move agarbatti/dhoop rituals to an open balcony or minimize duration away from bedrooms.',
      'Enforce a strict smoke-free indoor and balcony policy.',
    ],
  },
  {
    id: 'indoor-door-seals',
    title: 'Draft Stoppers & Weatherstripping on Gaps',
    tier: 'low_cost',
    estimatedCostINR: '₹250 – ₹600',
    reasoning:
      'Visible gaps under main doors and loose sliding window frames allow continuous outdoor smog leakage even when windows are shut.',
    ventilationTradeOff:
      'Reduces passive infiltration; pair with intentional 20-minute midday fresh-air flushing so indoor air does not become stale.',
    steps: [
      'Apply adhesive foam weatherstripping tape along sliding window tracks.',
      'Slide a fabric or silicone draft stopper under exterior-facing doors.',
      'Keep bedroom doors closed at night if filtration is focused in sleeping zones.',
    ],
  },
  {
    id: 'indoor-n95-mask',
    title: 'Certified N95 / FFP2 Mask Fit for High-Risk Errands',
    tier: 'low_cost',
    estimatedCostINR: '₹150 – ₹450 / person',
    reasoning:
      'Cloth and surgical masks leave wide cheek gaps and do not filter sub-2.5 micron winter smog particles effectively.',
    ventilationTradeOff:
      'Applies outdoors/in transit; ensure proper nose-clip seal and replace when breathing resistance rises or mask gets damp.',
    steps: [
      'Use BIS-certified or NIOSH N95 / KN95 respirators with snug nose wire for outdoor commutes when CPCB AQI > 200.',
      'Avoid valved masks in crowded indoor transit; check child-appropriate sizing rather than forcing adult masks.',
    ],
  },
  {
    id: 'indoor-hepa-purifier',
    title: 'True HEPA (H13) Bedroom Air Purifier Sizing',
    tier: 'long_term',
    estimatedCostINR: '₹7,500 – ₹15,000',
    reasoning:
      'True HEPA H13 mechanical filtration captures ≥99.95% of 0.3 µm particles without generating ozone, making bedrooms a low-PM2.5 recovery zone during 8 hours of sleep.',
    ventilationTradeOff:
      'Purifiers filter particulates (and carbon pre-filters reduce some gases) but do NOT remove CO₂—continue brief midday ventilation.',
    avoidNote:
      'Avoid ionizers, UV-only units, or ozone-generating air cleaners, which can emit lung-irritating ozone. Houseplants cannot substitute for HEPA CADR.',
    steps: [
      'Match CADR (Clean Air Delivery Rate, m³/h) to room volume: aim for 4–5 air changes per hour (ACH) in the primary bedroom.',
      'Place away from walls/curtains and run continuously on Medium/Auto overnight with doors closed.',
      'Clean outer mesh pre-filter every 2 weeks; budget ₹1,500–₹2,800/year for replacement HEPA filters.',
    ],
  },
  {
    id: 'indoor-induction-upgrade',
    title: 'Electric Induction / Chimney Upgrade for Kitchens',
    tier: 'long_term',
    estimatedCostINR: '₹2,500 – ₹9,000',
    reasoning:
      'Replacing solid biomass or supplementing open LPG flames with electric induction eliminates indoor NO₂ and CO combustion emissions at the burner.',
    ventilationTradeOff:
      'Still generates cooking oil aerosols during frying, so exhaust ventilation remains necessary.',
    steps: [
      'Use an electric kettle, rice cooker, or single induction cooktop for daily tea/boiling tasks.',
      'If using biomass/kerosene, prioritize clean LPG/PNG or electric transitions immediately.',
    ],
  },
];
