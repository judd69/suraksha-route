# SurakshaRoute

**Every child accounted for. Every morning.**

SurakshaRoute is a school-transport safety dispatch desk built in India, for the world. GPS tells a school where the bus is. It does not tell anyone whether every child who should be on that bus actually is. SurakshaRoute closes that gap: the bus does not depart until every child on the manifest is accounted for.

> **Honest status:** this repository is a **simulated demo**, built in public. All children, routes, schools and numbers in the demo are fictional and labelled simulated. There is no live deployment, no partner school, and no real student data. Production capabilities (QR/RFID boarding, offline sync, automatic parent messaging, AIS-140 GPS feed) are a roadmap, not shipped features.

## What the demo does

Open `index.html` in a browser (or serve the folder with any static server). Everything runs client-side; an imported manifest stays in your browser tab and is never uploaded.

- **Departure gate** — import a manifest by CSV, mark each child boarded / absent / on leave per stop. Any unaccounted child holds the bus, starts an escalation clock, and produces ready-to-send parent alerts in English and Hinglish (with a WhatsApp link when a guardian number is entered).
- **Event log + morning report** — every action is logged; the morning report downloads as a file.
- **Pre-departure risk planner** — route risk with mitigations, a latest-safe-departure time, and honest ETA ranges instead of false-precision point estimates.
- **Driver coaching** — route-adjusted driver scorecards, so drivers are judged against their route's difficulty, not a raw league table.
- **ETA calibration checker** — measures whether the promised ETA bands actually contain reality (band coverage + mean absolute error).
- **Privacy-exposure audit** — checks what child data a system collects and flags over-collection. No child face recognition, by design.
- **Open benchmark record** — download an anonymised record so ETA honesty and boarding reconciliation can be compared openly across systems.

## Not India's first — and that's fine

School-bus GPS + RFID boarding already exists in India. Public products checked in December 2026 include [SpotMyRoute](https://www.spotmyroute.com/), [DriverGuardian](https://driverguardian.in/) and [Satcop](https://www.satcop.com/school-bus-safety-system/). SurakshaRoute does not claim to be India's first.

Where it tries to differ:

1. **The departure gate** — reconciliation as a hard stop, not a dashboard afterthought.
2. **ETA honesty** — calibrated ranges with measured coverage, not a single confident minute.
3. **Privacy minimalism** — collect the least child data that still keeps children safe; audit the exposure.
4. **An open benchmark** — anonymised, comparable records instead of unverifiable marketing claims.

## Roadmap (not yet built)

- QR / RFID boarding capture at the bus door
- Offline-first sync for low-connectivity routes
- Automatic parent alerts (SMS / WhatsApp) from the gate
- AIS-140 compliant GPS feed integration
- A real school pilot with measured, published results

## Tech

Single self-contained `index.html` — vanilla JS with GSAP + ScrollTrigger animation (reduced-motion and no-GSAP fallbacks included), phone-friendly responsive layout. No build step, no backend, no tracking.

## License

[MIT](LICENSE)
