/* Pure planning helpers: slider band labels and clock formatting. */
export function bandLabel(v, words) {
  return words[Math.min(words.length - 1, Math.floor(v / 100 * words.length))];
}
export function fmtMins(total) {
  total = ((total % 1440) + 1440) % 1440;
  var h = Math.floor(total / 60), m = Math.round(total % 60);
  if (m === 60) { h = (h + 1) % 24; m = 0; }
  var ap = h >= 12 ? "PM" : "AM", h12 = h % 12 === 0 ? 12 : h % 12;
  return h12 + ":" + (m < 10 ? "0" : "") + m + " " + ap;
}
