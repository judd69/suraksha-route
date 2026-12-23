# Changelog

## 0.2.1 — 2026-12-23

- Webapp UI stays in English by default; the ALERT LANGUAGE toggle switches
  parent/school alert messages between English and Hinglish only.
- Hero is now a real photograph (school children in uniform on a bus in
  Wadgaon, Maharashtra; NEOSiAM 18+ via Pexels, free licence, credited in
  the caption) — the earlier AI-generated illustration is gone.
- Removed the internal "Copy the one-line pitch" control from the public
  page.

## 0.2.0 — 2026-12-23

Restructured from a single 1.18 MB `index.html` into a senior-engineer repo,
preserving all functionality:

- `index.html` is now a ~58 KB markup shell loading `dist/styles.css` +
  `dist/app.js` (GitHub Pages: branch `main`, folder `/`).
- CSS split into 7 numbered layers under `src/styles/`.
- JS split into 7 shared-scope UI modules under `src/js/` (motion, dispatch
  desk, planner/coaching, calibration/privacy, command centre, field ops,
  pricing/pitch), concatenated in manifest order inside one IIFE.
- Pure logic extracted to unit-tested ES modules in `src/core/`
  (text, manifest, planning, geo, pricing — pricing is the single source of
  truth for the published ₹299/₹199 rates).
- Hero illustration optimised 2048×1152 / 753 KB → 1600×900 / ~150 KB WebP,
  kept as a data-URI module (`src/assets/hero.js`) because this repo is
  pushed through a UTF-8-only connector.
- Zero-dependency `scripts/build.mjs` (+ `--check`), `scripts/serve.mjs`,
  `node:test` suites (core unit + smoke/honest-claims guardrails), docs
  (architecture/development/privacy/roadmap/CI — the Actions workflow is
  prepared but needs a one-time web-UI add because the GitHub App token
  cannot write workflow files; see `docs/CI.md`), fictional examples,
  issue/PR templates.

## 0.1.0 — 2026-12-23

Initial public demo: departure gate with boarding reconciliation and parent
alerts, command centre with three live role screens, trip replay with delay
injection, pre-trip inspection gate, QR boarding with wrong-bus detection,
back-seat sweep, SOS packet, substitute-driver handover, live GPS/geofence,
AIS-140 telemetry analysis, offline sync packets, ETA calibration, privacy
audit, open benchmark record, published minimalist pricing
(₹0 pilot / ₹299 per bus/month / ₹199 district, parents free).
Simulated demo; only real school data is missing.
