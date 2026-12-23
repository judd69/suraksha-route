# Contributing

Thanks for helping keep children accounted for.

## Ground rules

- **Never commit real child data** — no real names, guardian numbers, stop
  coordinates, or school manifests. Fictional samples live in `examples/`.
- **Honest claims only.** No deployment/partner/user/metric claims without
  evidence. This is not India's first school-bus safety system; don't
  reintroduce that claim.
- **Privacy minimalism.** No child face recognition, no tracking, no new
  data collection without updating `docs/PRIVACY.md` first.
- **Phone-first.** Attendants use cheap Android phones, one hand, bright
  sunlight. Big tap targets, sticky counts, readable contrast.

## Making a change

```bash
npm run serve   # http://localhost:4173
# edit src/ (never dist/)
npm run build
npm run check
```

Read `docs/ARCHITECTURE.md` for the shared-scope module contract and
`docs/DEVELOPMENT.md` for where things go. Pure logic goes in `src/core/`
with a unit test.
