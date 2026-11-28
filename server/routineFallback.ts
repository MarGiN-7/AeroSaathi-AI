import type { AirQualitySnapshot, UserProfile, DailyRoutinePlan, RoutineSlot } from '../src/types/aerosaathi.ts';

export function buildRuleBasedRoutine(
  profile: UserProfile,
  snapshot: AirQualitySnapshot
): DailyRoutinePlan {
  const highSmog = snapshot.cpcb.aqi > 200;
  const bestWin = snapshot.recommendedWindows.bestWindowLabel;
  const peakWin = snapshot.recommendedWindows.peakAvoidLabel;
  const hasSensitive =
    profile.sensitiveGroups.some((s) => s !== 'none') ||
    profile.ageGroups.includes('infant_child') ||
    profile.ageGroups.includes('elderly');

  const slots: RoutineSlot[] = [
    {
      id: 'morning',
      title: 'Morning Awakening & Prep',
      originalTime: '06:30',
      originalActivity: 'Open bedroom windows for fresh air and tea prep',
      optimizedTime: '06:45',
      optimizedActivity: highSmog
        ? 'Keep windows closed; run kitchen exhaust during morning tea/breakfast'
        : 'Light morning prep with brief cross-breeze check',
      whatToDo: highSmog
        ? 'Delay opening exterior windows during early-morning inversion trapping.'
        : 'Proceed normally while keeping kitchen exhaust running while cooking.',
      whyRelevant: `Current PM2.5 is ${Math.round(snapshot.pollutants.pm25)} µg/m³ (peak around ${peakWin}).`,
      alternative: 'Use damp wiping instead of dry sweeping for morning floors.',
      impactDomain: 'personal_exposure',
      expectedBenefit: 'Avoids letting morning peak ambient PM2.5 flood sleeping rooms.',
      uncertaintyAndSafety:
        'Modeled hourly trend carries ±12–20% uncertainty; does not guarantee zero indoor infiltration.',
    },
    {
      id: 'exercise',
      title: 'Physical Activity & Exercise',
      originalTime: '07:00',
      originalActivity: '30-min outdoor walk or jog in neighborhood park',
      optimizedTime: highSmog ? '07:15 (Indoors)' : bestWin.split('–')[0].trim(),
      optimizedActivity: highSmog
        ? 'Indoor mobility, yoga, or strength circuit away from windows'
        : `Moderate outdoor walk during cleaner window (${bestWin})`,
      whatToDo: highSmog
        ? 'Move vigorous cardio indoors today; avoid heavy breathing near morning traffic.'
        : 'Keep outdoor exercise moderate and away from main arterial roads.',
      whyRelevant: `CPCB AQI is ${snapshot.cpcb.aqi} (${snapshot.cpcb.category}); exertion raises breathing rate.`,
      alternative: '15–20 min indoor stretching + stair climbs or guided bodyweight workout.',
      impactDomain: 'personal_exposure',
      expectedBenefit: 'Substantially lowers high-minute-ventilation particle intake proxy.',
      uncertaintyAndSafety:
        'Not medical advice; anyone with asthma or chest discomfort should follow a doctor’s plan.',
    },
    {
      id: 'school_commute',
      title: 'School Commute',
      originalTime: profile.workSchoolStart,
      originalActivity: 'Open auto/walk to school bus stop during morning rush',
      optimizedTime: profile.workSchoolStart,
      optimizedActivity:
        'Enclosed transit / shared carpool with fitted N95 for older children; avoid roadside idling',
      whatToDo: hasSensitive
        ? 'Minimize roadside wait time; arrive right as the bus/pool arrives and turn off waiting engines.'
        : 'Prefer enclosed cabin transit or well-ventilated off-peak route.',
      whyRelevant: 'Morning traffic emissions + low boundary layer concentrate roadside PM2.5 and NO₂.',
      alternative: 'Coordinate neighborhood parent carpool (3+ kids) to cut vehicles outside school gates.',
      impactDomain: 'both',
      expectedBenefit: 'Reduces child exposure while cutting per-passenger school-run CO₂.',
      uncertaintyAndSafety:
        'Only use properly sized N95 masks for children who tolerate them comfortably; never mask infants.',
    },
    {
      id: 'work_commute',
      title: 'Work Commute',
      originalTime: profile.workSchoolStart,
      originalActivity: `${profile.commuteDistanceKm} km via ${profile.preferredTransport.replace(/_/g, ' ')}`,
      optimizedTime: highSmog ? '09:30 or Remote if possible' : profile.workSchoolStart,
      optimizedActivity:
        profile.preferredTransport === 'private_car'
          ? 'Metro / EV bus, or 3-person carpool with cabin AC on recirculate'
          : 'Enclosed public transit (Metro/CNG bus) or carpool during severe smog',
      whatToDo:
        'Switch away from solo petrol driving or open two-wheeler/cycling when CPCB AQI exceeds 200.',
      whyRelevant:
        'Metro/bus slashes CO₂ per km while enclosed cabins reduce direct roadside particulate exposure.',
      alternative: 'Request 1–2 remote-work days/week during severe winter smog alerts.',
      impactDomain: 'both',
      expectedBenefit: 'Lowers daily transport CO₂ footprint and avoids peak roadside inhalation.',
      uncertaintyAndSafety:
        'Scenario estimates exclude real-time traffic congestion delays.',
    },
    {
      id: 'household_chores',
      title: 'Cleaning & Kitchen Chores',
      originalTime: '10:30',
      originalActivity: 'Dry broom sweeping and open-pan cooking without exhaust',
      optimizedTime: '11:00',
      optimizedActivity: 'Wet mopping + active exhaust fan + pot lids on stove',
      whatToDo: 'Eliminate dry dusting and run kitchen ventilation for 10 min post-cooking.',
      whyRelevant: 'Dry sweeping and frying create indoor PM2.5 spikes that linger in closed winter homes.',
      alternative: 'Use induction/electric kettle for boiling tasks to cut indoor NO₂.',
      impactDomain: 'personal_exposure',
      expectedBenefit: 'Prevents indoor combustion & resuspended dust from compounding outdoor smog.',
      uncertaintyAndSafety: 'Ensure bathroom/kitchen exhaust paths vent outdoors, not into hallways.',
    },
    {
      id: 'indoor_ventilation',
      title: 'Timed Indoor Ventilation Window',
      originalTime: 'All day partially open',
      originalActivity: 'Leave balcony door/windows cracked throughout the day',
      optimizedTime: bestWin,
      optimizedActivity: `Assess indoor and outdoor air before ventilating; ${bestWin} is relatively lower, not necessarily safe.`,
      whatToDo: 'Maintain necessary ventilation and use suitable kitchen exhaust; avoid unnecessary outdoor air infiltration when pollution is high.',
      whyRelevant: `Forecast shows relatively lower ambient PM2.5 around ${bestWin} (avg ~${snapshot.recommendedWindows.bestWindowAvgPm25} µg/m³).`,
      alternative: 'Keep doors closed in sleeping room afterward; run HEPA purifier if available.',
      impactDomain: 'personal_exposure',
      expectedBenefit: 'Flushes indoor CO₂ and cooking fumes during the lowest-PM2.5 window.',
      uncertaintyAndSafety:
        'If sudden local smoke/burning occurs outdoors, close windows immediately regardless of forecast.',
    },
    {
      id: 'shopping',
      title: 'Errands & Groceries',
      originalTime: '18:30',
      originalActivity: 'Evening peak-hour trip to market by solo vehicle',
      optimizedTime: bestWin,
      optimizedActivity: 'Combine errands into midday window or consolidated weekly delivery/walk',
      whatToDo: 'Batch errands outside 17:30–21:00 evening inversion and traffic surge.',
      whyRelevant: 'Evening boundary layer drops rapidly after sunset, trapping tailpipe emissions.',
      alternative: 'Shared neighborhood errand run or off-peak local pick-up.',
      impactDomain: 'both',
      expectedBenefit: 'Cuts cold-start short vehicle trips and evening smog exposure.',
      uncertaintyAndSafety: 'Check live AQI update before heading out as winds shift.',
    },
    {
      id: 'evening_activities',
      title: 'Evening Family Time',
      originalTime: '17:30',
      originalActivity: 'Outdoor playground / evening park stroll',
      optimizedTime: '17:30 (Indoors)',
      optimizedActivity: hasSensitive
        ? 'Indoor games, reading, or low-dust craft activities'
        : 'Keep outdoor play under 15 min if CPCB AQI < 200; otherwise move indoors',
      whatToDo: 'Protect children and elderly from evening inversion buildup after 17:00.',
      whyRelevant: 'Evening cooling traps smoke, road dust, and vehicle exhaust near breathing height.',
      alternative: 'Weekend midday park visit if dispersion improves.',
      impactDomain: 'personal_exposure',
      expectedBenefit: 'Shields sensitive lungs during rising evening PM2.5 hours.',
      uncertaintyAndSafety: 'Seek medical care promptly if anyone develops wheezing or shortness of breath.',
    },
    {
      id: 'sleep_prep',
      title: 'Sleep Zone Preparation',
      originalTime: '22:00',
      originalActivity: 'Burn mosquito coil or leave hallway window unsealed',
      optimizedTime: '21:45',
      optimizedActivity:
        'Zero indoor smoke (no coils/incense), draft-stop exterior door, run HEPA on Night mode if owned',
      whatToDo: 'Turn bedrooms into an 8-hour low-particulate recovery sanctuary.',
      whyRelevant: 'Overnight ambient PM2.5 typically climbs steeply under winter inversion.',
      alternative: 'Use window mesh screens + damp-wiped bedroom surfaces if no purifier is available.',
      impactDomain: 'personal_exposure',
      expectedBenefit: 'Improves overnight air quality across 7–8 hours of sleep.',
      uncertaintyAndSafety: 'Never use ozone-generating air cleaners or ionizers in occupied bedrooms.',
    },
  ];

  return {
    aiMode: 'rule-based-demo',
    modelLabel: 'Rule-Based Demonstration Mode (Configure GEMINI_API_KEY for live Gemini)',
    generatedAt: new Date().toISOString(),
    headline: highSmog
      ? `High-Smog Protection & Low-Emission Schedule for ${profile.city}`
      : `Clean-Air & Low-Carbon Routine for ${profile.city}`,
    summary: `Adapted for a ${profile.householdSize}-member household (${profile.commuteDistanceKm} km commute). Identifies ${bestWin} as relatively lower pollution (not necessarily safe), while shifting high-exertion & peak commutes away from ${peakWin}.`,
    slots,
    safetyDisclaimer:
      'Recommendations provide general exposure-reduction and sustainability guidance based on modeled forecasts. They do not guarantee protection against pollution and do not replace medical advice.',
  };
}

