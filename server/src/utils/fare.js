export function calculateFare(distanceKm = 5) {
  const base = Number(process.env.BASE_FARE || 50);
  const perKm = Number(process.env.FARE_PER_KM || 14);
  const distance = Math.max(1, Number(distanceKm) || 5);
  return Math.round((base + distance * perKm) * 100) / 100;
}
