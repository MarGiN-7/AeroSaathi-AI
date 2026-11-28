import type { AirQualitySnapshot, UserProfile } from '../types/aerosaathi';

/** Modeled coordinates are rounded to 3 decimals by the backend. Demo data is never a substitute for another city. */
export function isSnapshotForProfile(profile: UserProfile, snapshot: AirQualitySnapshot): boolean {
  const normalize = (text: string) => text.trim().toLowerCase();
  const coordinatesMatch = Math.abs(profile.latitude - snapshot.latitude) <= 0.0011 &&
    Math.abs(profile.longitude - snapshot.longitude) <= 0.0011;
  if (!coordinatesMatch) return false;
  if (snapshot.provenance === 'demo-scenario') {
    return profile.isDemoHousehold && normalize(profile.city) === 'new delhi';
  }
  return normalize(profile.city) === normalize(snapshot.locationName);
}
