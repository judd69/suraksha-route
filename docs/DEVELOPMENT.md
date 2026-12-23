# Development

Zero dependencies. You need Node ≥ 20 and a browser.

```bash
npm run serve     # http://localhost:4173 (PORT=8080 to change)
npm run build     # regenerate dist/app.js + dist/styles.css from src/
npm test          # node:test — core unit tests + smoke/guardrail tests
npm run check     # build freshness + tests + bundle syntax check
```

## Workflow

1. Edit `src/` (never `dist/` — it is generated and CI checks freshness).
2. `npm run build`
3. `npm run check`
4. Open the page on a phone-sized viewport. Phone-friendliness, colour
   harmony, animation and responsiveness are assumed defaults, not extras:
   check tap targets, the sticky counts, and the held-bus alert jump.
5. Reduced-motion and no-GSAP fallbacks must keep all content visible.

## Where things go

| Change | Place |
|---|---|
| Pure logic (parsing, maths, pricing) | `src/core/*.js` + a test in `tests/core.test.mjs` |
| UI behaviour | the matching `src/js/*.js` module (see its header contract) |
| Styling | the matching numbered layer in `src/styles/` |
| Copy / markup | `index.html` |
| Sample data | `examples/` (fictional only — never real child data) |

## Deployment

GitHub Pages, branch `main`, folder `/` (root — not `/docs`).
`index.html` loads `dist/styles.css` and `dist/app.js`; both are committed,
so Pages needs no build step.
