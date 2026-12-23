/* Published minimalist pricing — single source of truth.
   Operating cost is genuinely very low (no hardware, no SIMs, no video
   storage, no per-message markup, offline-first), so the price stays in
   the low hundreds. Parents pay ₹0 at every tier. */
export var STANDARD_RATE = 299;   /* ₹ per bus / month */
export var DISTRICT_RATE = 199;   /* ₹ per bus / month, 40+ buses */
export var DISTRICT_THRESHOLD = 40;
export function pricingFor(buses) {
  var n = Math.max(0, Math.floor(+buses || 0));
  var district = n >= DISTRICT_THRESHOLD;
  var rate = district ? DISTRICT_RATE : STANDARD_RATE;
  return { buses: n, rate: rate, monthly: n * rate, yearly: n * rate * 12, district: district };
}
