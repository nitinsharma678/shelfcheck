/**
 * Haversine Formula Utility for calculating exact distance between two GPS coordinates
 * Earth mean radius: 6371 km
 */

export interface HaversineResult {
  distanceMeters: number;
  distanceKm: number;
  formatted: string;
}

export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): HaversineResult {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = R * c;
  const distanceMeters = Math.round(distanceKm * 1000);

  let formatted = '';
  if (distanceMeters < 1000) {
    formatted = `${distanceMeters}m away`;
  } else {
    formatted = `${distanceKm.toFixed(1)} km away`;
  }

  return {
    distanceMeters,
    distanceKm: Number(distanceKm.toFixed(2)),
    formatted,
  };
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
