/* Pure geodesy. Returns metres between two WGS84 points. */
export function haversine(lat1, lon1, lat2, lon2) {
  var R = 6371000, dLa = (lat2 - lat1) * Math.PI / 180, dLo = (lon2 - lon1) * Math.PI / 180;
  var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return 2 * R * Math.asin(Math.sqrt(a));
}
