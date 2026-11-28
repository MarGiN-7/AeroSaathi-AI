/** Runtime validation for untrusted JSON. TypeScript annotations alone do not validate HTTP requests. */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
export const isText = (value: unknown, max = 2000): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max;
export const isNumber = (value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const texts = (value: unknown, max = 20): boolean =>
  Array.isArray(value) && value.length <= max && value.every((item) => isText(item));
const modes = ['walking', 'cycling', 'public_transit', 'carpool', 'private_car', 'electric_vehicle', 'remote_work'];
const mode = (value: unknown) => typeof value === 'string' && modes.includes(value);

export function parseCoordinate(value: unknown, limit: number): number | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const parsed = Number(value);
  return isNumber(parsed, -limit, limit) ? parsed : undefined;
}

export function validProfile(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return isText(value.city, 100) && typeof value.isDemoHousehold === 'boolean' && isNumber(value.latitude, -90, 90) &&
    isNumber(value.longitude, -180, 180) && isNumber(value.householdSize, 1, 12) &&
    texts(value.ageGroups) && texts(value.sensitiveGroups) &&
    isText(value.workSchoolStart, 20) && isText(value.workSchoolEnd, 20) &&
    isNumber(value.commuteDistanceKm, 0, 80) && mode(value.preferredTransport) &&
    isText(value.ventilationType, 50) && isText(value.cookingHabit, 50) &&
    typeof value.hasAirPurifier === 'boolean' && isNumber(value.monthlyBudgetINR) &&
    (value.language === 'en' || value.language === 'hi');
}

export function validSnapshot(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const { cpcb, usEpa, pollutants, weather, recommendedWindows } = value;
  return isText(value.locationName, 200) && isNumber(value.latitude, -90, 90) && isNumber(value.longitude, -180, 180) &&
    ['live-modeled', 'cached-modeled', 'demo-scenario'].includes(String(value.provenance)) &&
    isRecord(cpcb) && isNumber(cpcb.aqi, 0, 500) && isText(cpcb.category, 80) && isText(cpcb.dominantPollutant, 40) &&
    isRecord(usEpa) && isNumber(usEpa.aqi, 0, 500) &&
    isRecord(pollutants) && isNumber(pollutants.pm25) && isNumber(pollutants.pm10) &&
    isRecord(weather) && isNumber(weather.windSpeedKmh) && isNumber(weather.humidityPct, 0, 100) &&
    isRecord(recommendedWindows) && isText(recommendedWindows.bestWindowLabel, 100) &&
    isText(recommendedWindows.peakAvoidLabel, 100) && isNumber(recommendedWindows.bestWindowAvgPm25) &&
    isNumber(recommendedWindows.peakAvoidMaxPm25);
}

export function validSimulation(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const { inputs, deltas, warnings } = value;
  return isRecord(inputs) && mode(inputs.baselineMode) && mode(inputs.alternativeMode) &&
    isNumber(inputs.travelDistanceKm, 0, 80) && isNumber(inputs.participatingMembers, 1, 12) &&
    isRecord(deltas) && ['exposureChangePct', 'exposureChangeUgH', 'co2AvoidedDailyKg', 'co2AvoidedMonthlyKg']
      .every((key) => isNumber(deltas[key], -Number.MAX_SAFE_INTEGER)) && texts(warnings, 30);
}

export function validHistory(value: unknown): boolean {
  return Array.isArray(value) && value.length <= 100 && value.every((message) =>
    isRecord(message) && (message.role === 'user' || message.role === 'assistant') && isText(message.content, 30000));
}
