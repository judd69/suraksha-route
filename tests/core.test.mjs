import { test } from "node:test";
import assert from "node:assert/strict";
import { esc, inr } from "../src/core/text.js";
import { countStatuses, parseManifestCsv, childCode } from "../src/core/manifest.js";
import { bandLabel, fmtMins } from "../src/core/planning.js";
import { haversine } from "../src/core/geo.js";
import { pricingFor, STANDARD_RATE, DISTRICT_RATE } from "../src/core/pricing.js";

test("esc neutralises HTML metacharacters", () => {
  assert.equal(esc('<a href="x">&\''), "&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  assert.equal(esc(null), "");
  assert.equal(esc(42), "42");
});

test("inr formats Indian digit grouping", () => {
  assert.equal(inr(299), "₹299");
  assert.equal(inr(11960), "₹11,960");
});

test("countStatuses is the departure-gate truth", () => {
  const kids = [
    { status: "boarded" }, { status: "boarded" },
    { status: "pending" }, { status: "absent" }, { status: "leave" },
  ];
  assert.deepEqual(countStatuses(kids),
    { boarded: 2, accounted: 2, pending: 1, total: 5 });
  assert.deepEqual(countStatuses([]),
    { boarded: 0, accounted: 0, pending: 0, total: 0 });
});

test("parseManifestCsv skips the header and pins stop coordinates", () => {
  let id = 1;
  const coords = {};
  const out = parseManifestCsv(
    "name,stop,guardian,phone,stop_lat,stop_lon\n" +
    "Aarav Sharma,Powai Plaza,Mrs Sharma,9812345678,19.1176,72.9060\n" +
    "Meera Nair,Powai Plaza,Mr Nair,,,\n" +
    "broken-row\n",
    () => id++, coords);
  assert.equal(out.length, 2);
  assert.equal(out[0].status, "pending");
  assert.equal(out[0].phone, "9812345678");
  assert.deepEqual(coords["Powai Plaza"], { lat: 19.1176, lon: 72.906 });
});

test("parseManifestCsv rejects impossible coordinates", () => {
  const coords = {};
  parseManifestCsv("Kid,Stop,G,,999,999", () => 1, coords);
  assert.deepEqual(coords, {});
});

test("childCode is stable and zero-padded", () => {
  assert.equal(childCode(0), "SR-001");
  assert.equal(childCode(11), "SR-012");
  assert.equal(childCode(998), "SR-999");
});

test("bandLabel clamps to the last word", () => {
  const words = ["Dry", "Light", "Moderate", "Heavy", "Cloudburst"];
  assert.equal(bandLabel(0, words), "Dry");
  assert.equal(bandLabel(50, words), "Moderate");
  assert.equal(bandLabel(100, words), "Cloudburst");
});

test("fmtMins wraps midnight and noon correctly", () => {
  assert.equal(fmtMins(402), "6:42 AM");
  assert.equal(fmtMins(720), "12:00 PM");
  assert.equal(fmtMins(1440), "12:00 AM");
  assert.equal(fmtMins(-30), "11:30 PM");
});

test("haversine: Powai Plaza to Marol Naka is roughly 2.8 km", () => {
  const d = haversine(19.1176, 72.9060, 19.1185, 72.8798);
  assert.ok(d > 2600 && d < 3000, `got ${d}`);
  assert.equal(haversine(19.1, 72.9, 19.1, 72.9), 0);
});

test("pricing stays minimalist and published", () => {
  assert.equal(STANDARD_RATE, 299);
  assert.equal(DISTRICT_RATE, 199);
  assert.deepEqual(pricingFor(1),
    { buses: 1, rate: 299, monthly: 299, yearly: 3588, district: false });
  assert.equal(pricingFor(39).rate, 299);
  assert.equal(pricingFor(40).rate, 199);
  assert.equal(pricingFor(40).district, true);
  assert.equal(pricingFor(0).monthly, 0);
});
