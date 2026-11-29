export function projectLocal(origin, lat, lon) {
  const originLatitude = origin.lat * Math.PI / 180;
  return [(lon - origin.lon) * 60 * Math.cos(originLatitude), (lat - origin.lat) * 60];
}
