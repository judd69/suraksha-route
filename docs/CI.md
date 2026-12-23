# CI

The check suite is `npm run check` (bundle freshness + tests + syntax).
A GitHub Actions workflow for it is prepared at `.github/workflows/ci.yml`
in the local source tree, but the Muse GitHub App token cannot write
workflow files (GitHub returns `403 Resource not accessible by integration`
for `.github/workflows/*` — the App lacks the Workflows permission).

One-time fix, 30 seconds in the GitHub web UI:

1. Open https://github.com/judd69/suraksha-route → **Add file → Create new file**
2. Name it `.github/workflows/ci.yml`
3. Paste:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      # Zero dependencies: nothing to install.
      - name: Bundle freshness (dist/ must match src/)
        run: node scripts/build.mjs --check
      - name: Tests (core unit + smoke/guardrails)
        run: node --test tests/*.test.mjs
      - name: Bundle syntax
        run: node --check dist/app.js
```

4. Commit to `main`. Every push/PR then runs the same checks locally
   available via `npm run check`.
