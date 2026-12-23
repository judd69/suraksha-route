/* Pure manifest logic: status counting and CSV import parsing.
   parseManifestCsv mutates only the stopCoords object it is handed. */
export function countStatuses(children) {
  var b = 0, a = 0, p = 0;
  children.forEach(function (c) {
    if (c.status === "boarded") b++;
    else if (c.status === "pending") p++;
    else a++;
  });
  return { boarded: b, accounted: a, pending: p, total: children.length };
}
export function parseManifestCsv(text, nextId, stopCoords) {
  var rows = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  var out = [];
  rows.forEach(function (line, idx) {
    var parts = line.split(",").map(function (p) { return p.trim().replace(/^"|"$/g, ""); });
    if (idx === 0 && /^name$/i.test(parts[0])) return;
    if (parts.length >= 2 && parts[0] && parts[1]) {
      out.push({ id: nextId(), name: parts[0], stop: parts[1], guardian: parts[2] || "", phone: parts[3] || "", status: "pending" });
      var la = parseFloat(parts[4]), lo = parseFloat(parts[5]);
      if (isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) {
        stopCoords[parts[1]] = { lat: la, lon: lo };
      }
    }
  });
  return out;
}
export function childCode(i) { return "SR-" + String(i + 1).padStart(3, "0"); }
