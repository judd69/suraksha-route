# Privacy

SurakshaRoute handles the most sensitive data there is — where children are.
The design rule is **collect the least child data that still keeps children
safe**, and prove it in the open (the demo ships a privacy-exposure audit).

- **No child face recognition.** Ever. Boarding is reconciled by an adult
  with a manifest and a QR card, not by biometrics.
- **No backend, no accounts, no tracking** in this repository. An imported
  manifest stays in the browser tab; it is never uploaded.
- **Exports are explicit.** Morning reports, benchmark records (anonymised),
  manifest round-trips and sync packets leave the device only when a human
  taps download/share.
- **Alerts are human-sent.** WhatsApp/SMS/call links are pre-filled; the
  attendant presses send. No silent messaging about a child.
- **Demo data is fictional** and labelled simulated. Never commit real
  student names, guardian numbers, or stop coordinates to this repo —
  see `examples/` for the fictional sample format.
- **Pricing has no per-parent charge** and no data monetisation. Parents
  pay ₹0 at every tier.

If a future backend is added (live AIS-140 feed, automatic sending), this
document must be updated first, with data-residency, retention and deletion
terms a school can actually read.
