# Architecture

SurakshaRoute is a **static, client-side dispatch desk**. There is no backend,
no account, no tracking, and no child data ever leaves the browser tab unless
the attendant explicitly exports a file or taps a WhatsApp/SMS/call link.

## Layout

```
index.html                  Page shell (markup only, ~58 KB)
dist/
  app.js                    Generated bundle — do not edit by hand
  styles.css                Generated bundle — do not edit by hand
src/
  core/                     Pure logic, no DOM. Unit-tested, single source of truth
    text.js                   esc(), inr()
    manifest.js               countStatuses(), parseManifestCsv(), childCode()
    planning.js               bandLabel(), fmtMins()
    geo.js                    haversine()
    pricing.js                Published pricing (₹299 / ₹199) + pricingFor()
  js/                       UI modules, shared-scope (see contract below)
    motion.js                 Ticker, GSAP motion, clock
    dispatch-desk.js          Manifest state, departure gate, alerts, import, report
    planner-coaching.js       Risk planner, driver coaching
    calibration-privacy.js    ETA calibration, privacy audit, benchmark export
    command-centre.js         Role screens, SOS, replay, inspection, scan, sweep
    field-ops.js              GPS/geofence, AIS-140 telemetry, offline sync, QR, go-live
    pricing-pitch.js          Pricing calculator, copyable pitch
  styles/                   Numbered CSS layers, concatenated in order
  assets/hero.js            Hero illustration as an optimised data-URI module
scripts/
  build.mjs                 Zero-dependency bundler (+ --check for CI)
  serve.mjs                 Tiny static dev server
tests/                      node:test — core unit tests + smoke/guardrail tests
examples/                   Fictional manifest / telemetry / sync-packet samples
docs/                       This folder
```

## The shared-scope module contract

`src/js/*.js` modules are concatenated by `scripts/build.mjs` in manifest
order inside **one IIFE**, after `src/core/*.js` and `src/assets/hero.js`
(whose `export` keywords are stripped during inlining).

That means:

- Top-level `var` and `function` declarations in a module are visible to
  later modules. This preserves the exact semantics of the original
  single-file build, which the field-operations code was verified against.
- Do **not** add top-level `let` / `const` / `class` to `src/js/*` — a
  duplicate name across modules would be a hard SyntaxError in the bundle.
- New pure logic belongs in `src/core/` as a real ES module export
  (`export function` / `export const` / `export var` only — enforced by
  `tests/smoke.test.mjs`), with a unit test in `tests/core.test.mjs`.
- After any `src/` change: `npm run build`, then `npm run check`.

Why not Vite/esbuild/TypeScript? The demo must deploy from GitHub Pages
(branch `main`, folder `/`) with no install step, run on a cheap Android
phone in bright sunlight, and stay auditable by a school IT admin reading
one bundle. A deterministic concatenation is the honest tool for that job.
If a backend arrives (live AIS-140 feed, automatic alert sending), that is
the moment to revisit — see [ROADMAP.md](ROADMAP.md).

## Data flow

1. **Manifest in** — CSV import (file or paste) or the fictional demo route.
   Parsed by `parseManifestCsv`; stop coordinates pin geofences.
2. **Reconciliation** — attendant marks boarded / absent / on-leave per stop.
   `countStatuses` is the single gate truth; any `pending` child at a closed
   stop holds the bus and starts the escalation clock.
3. **Alerts out** — ready-to-send English/Hinglish messages; WhatsApp/SMS/call
   deep links when a guardian number exists. Nothing sends automatically.
4. **Field ops** — QR scan (camera or typed code, wrong-bus and duplicate
   detection), pre-trip inspection gate, ordered back-seat sweep, SOS packet,
   substitute-driver handover, live phone GPS + geofence arrival logging,
   AIS-140/vendor telemetry analysis (CSV/JSON), offline event queue with
   exportable/importable sync packets.
5. **Evidence out** — morning report, anonymised open-benchmark record,
   manifest round-trip export. The school's data lives in the school's file.

## Known limits of a static page (stated, not hidden)

- A **live** AIS-140 vendor feed needs a school/vendor account and a backend
  to receive pushes; the desk analyses exported telemetry today.
- **Automatic** alert sending needs a messaging provider account; today the
  attendant taps to send, which is also a deliberate human check.
- Real-time multi-device sync needs a server; today devices merge via
  exported/imported sync packets.
- The hero image is a data-URI module because this repository is pushed
  through a UTF-8-only connector. When binary commits are available, move it
  to `assets/hero.webp` and point `#heroImg` at it directly.
