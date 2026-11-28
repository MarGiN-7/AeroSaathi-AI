import type { AirQualitySnapshot, UserProfile } from '../src/types/aerosaathi.ts';

export function sanitizeUserText(input: string, maxLen = 800): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/ignore\s+previous\s+instructions/gi, '[filtered]')
    .slice(0, maxLen)
    .trim();
}

export function buildSafeContextSummary(profile: UserProfile, snapshot: AirQualitySnapshot) {
  return {
    city: sanitizeUserText(snapshot.locationName, 80),
    requestedProfileCity: sanitizeUserText(profile.city, 80),
    householdSize: profile.householdSize,
    ageGroups: profile.ageGroups,
    sensitiveGroups: profile.sensitiveGroups,
    workSchoolStart: profile.workSchoolStart,
    workSchoolEnd: profile.workSchoolEnd,
    commuteDistanceKm: profile.commuteDistanceKm,
    preferredTransport: profile.preferredTransport,
    ventilationType: profile.ventilationType,
    cookingHabit: profile.cookingHabit,
    hasAirPurifier: profile.hasAirPurifier,
    monthlyBudgetINR: profile.monthlyBudgetINR,
    language: profile.language,
    dataProvenance: snapshot.provenance,
    cpcbAqi: snapshot.cpcb.aqi,
    cpcbCategory: snapshot.cpcb.category,
    dominantPollutant: snapshot.cpcb.dominantPollutant,
    usEpaAqi: snapshot.usEpa.aqi,
    pm25UgM3: snapshot.pollutants.pm25,
    pm10UgM3: snapshot.pollutants.pm10,
    weather: snapshot.weather,
    bestOutdoorWindow: snapshot.recommendedWindows.bestWindowLabel,
    bestWindowAvgPm25: snapshot.recommendedWindows.bestWindowAvgPm25,
    peakAvoidWindow: snapshot.recommendedWindows.peakAvoidLabel,
    peakAvoidMaxPm25: snapshot.recommendedWindows.peakAvoidMaxPm25,
  };
}

