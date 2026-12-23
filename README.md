# SurakshaRoute

**Every child accounted for. Every morning.**

SurakshaRoute is a school-transport safety dispatch desk built in India, for the world. GPS tells a school where the bus is. It does not tell anyone whether every child who should be on that bus actually is. SurakshaRoute closes that gap: the bus does not depart until every child on the manifest is accounted for.

> **Honest status:** this repository is a **simulated demo**, built in public. All children, routes, schools and numbers in the demo are fictional and labelled simulated. There is no live deployment, no partner school, and no real student data. The field-operations tools below are built and working client-side in the demo; the only missing input for a real run is a real school's manifest, guardian numbers and stop coordinates. A live AIS-140 vendor feed and automatic alert sending still need a school/vendor account to connect to — they are not claimed as deployed.

## What the demo does

Open `index.html` in a browser (or serve the folder with any static server). Everything runs client-side; an imported manifest stays in your browser tab and is never uploaded.

- **Departure gate** — import a manifest by CSV, mark each child boarded / absent / on leave per stop. Any unaccounted child holds the bus, starts an escalation clock, and produces ready-to-send parent alerts in English and Hinglish (with a WhatsApp link when a guardian number is entered).
- **Command centre** — three live-synced role screens (school office fleet board, parent phone, attendant phone) reading the same reconciliation state, plus trip replay with scrub/play and delay injection that widens the ETA range honestly.
- **Event log + morning report** — every action is logged; the morning report downloads as a file.
- **Pre-departure risk planner** — route risk with mitigations, a latest-safe-departure time, and honest ETA ranges instead of false-precision point estimates.
- **Driver coaching** — route-adjusted driver scorecards, so drivers are judged against their route's difficulty, not a raw league table.
- **ETA calibration checker** — measures whether the promised ETA bands actually contain reality (band coverage + mean absolute error).
- **Privacy-exposure audit** — checks what child data a system collects and flags over-collection. No child face recognition, by design.
- **Open benchmark record** — download an anonymised record so ETA honesty and boarding reconciliation can be compared openly across systems.

## Field operations

Built into the demo, attendant-first — big tap targets, one hand, bright sunlight, cheap Android phone, zero new hardware (the attendant's phone plus the bus's existing AIS-140 GPS):

- **QR boarding at the door** — generate the route's QR cards, scan with the camera or type a code; a valid scan marks the child boarded at the desk, duplicate taps are caught, and a wrong-bus code raises an alert instead of silently boarding.
- **Pre-trip inspection gate** — critical inspection items must clear before departure is allowed.
- **Back-seat sweep** — an ordered front → middle → last-row walk; the trip cannot close until the sweep is complete, so no child is left behind.
- **SOS incident packet** — one tap assembles the incident details for escalation.
- **Substitute-driver handover pack** — route, stops and manifest state packaged for a stand-in driver.
- **Live phone GPS + geofence checks** — arrival checks against stop coordinates.
- **AIS-140 telemetry analysis** — analyse AIS-140 / vendor telemetry in the desk (a live vendor feed still needs a school/vendor account).
- **Offline sync** — an offline event queue that syncs by packet between devices for low-connectivity routes.
- **Parent alerts** — WhatsApp / SMS / call alert actions from the gate, ready to send.

## Pricing — published, minimalist

Competitors hide prices; we print ours. Operating cost is genuinely very low — no new hardware, no per-parent charges — so pricing stays in the low hundreds:

- **₹0** — 14-day single-route pilot, judged on detection time.
- **₹299 per bus/month** — standard rate, same for a 4-bus school and a 60-bus fleet.
- **₹199 per bus/month** — district rate.
- **Parents free, always.**

A fleet calculator in the demo works out the total for any fleet size. For comparison, SpotMyRoute publishes ₹799–₹1,299 per bus/month (checked December 2026); most other platforms quote privately.

## Not India's first — and that's fine

School-bus GPS + RFID boarding already exists in India. Public products checked in December 2026 include [SpotMyRoute](https://www.spotmyroute.com/), [DriverGuardian](https://driverguardian.in/) and [Satcop](https://www.satcop.com/school-bus-safety-system/), with global platforms such as BusRight and Zonar also compared in the demo. SurakshaRoute does not claim to be India's first.

Where it tries to differ:

1. **The departure gate** — reconciliation as a hard stop, not a dashboard afterthought.
2. **Field operations on zero new hardware** — QR boarding, inspection gate, back-seat sweep, SOS packet and offline sync on the attendant's phone.
3. **ETA honesty** — calibrated ranges with measured coverage, not a single confident minute.
4. **Privacy minimalism** — collect the least child data that still keeps children safe; audit the exposure.
5. **Published minimalist pricing** — ₹299/₹199 per bus/month, printed, not "contact sales".
6. **An open benchmark** — anonymised, comparable records instead of unverifiable marketing claims.

## Roadmap

- A real school pilot with measured, published results (the missing input is school data, not software)
- Live AIS-140 vendor feed connection and automatic alert sending through a school/vendor account
- RFID boarding capture alongside QR, where a school already has tags

## Tech

Vanilla JS with GSAP + ScrollTrigger animation (reduced-motion and no-GSAP fallbacks included), phone-friendly responsive layout, no backend, no tracking, zero dependencies.

The repo is structured like a product, not a single HTML file:

```
index.html          page shell (~58 KB markup)
src/core/           pure logic, unit-tested (manifest, pricing, geo, planning, text)
src/js/             UI modules (motion, dispatch desk, planner, command centre, field ops…)
src/styles/         numbered CSS layers
src/assets/         real hero photograph, credited (optimised data-URI module)
scripts/            zero-dependency bundler + dev server
tests/              node:test core unit tests + smoke/honest-claims guardrails
docs/               architecture · development · privacy · roadmap
examples/           fictional manifest / telemetry / sync-packet samples
dist/               generated bundle, committed so GitHub Pages needs no build step
```

```bash
npm run serve   # http://localhost:4173
npm run build   # regenerate dist/ from src/
npm run check   # bundle freshness + tests + syntax check (see docs/CI.md)
```

Deployment: GitHub Pages, branch `main`, folder `/`. See
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the module contract and the
honest limits of a static page.

## License

[MIT](LICENSE)
