# Contributing

This repository is a public mirror of the Fingerprint Analyzer running on predaxia.com. Contributions are welcome but kept narrow.

## Yes

- Typo and grammar fixes
- Accessibility improvements (ARIA, keyboard navigation, screen reader copy)
- Clearer or more honest copy
- Better SVG icons (no icon fonts, ASCII-safe paths)
- New vectors that meet the methodology bar: documented source, no defaults, no fallback strings, no per-vector timeout
- Score factor refinements with documented rationale and test coverage
- Test cases that catch regressions we did not anticipate
- Translations (open an issue first so we can sync vocabulary)

## No

- Analytics. Any analytics. Not even "privacy-friendly" analytics.
- Third-party scripts.
- Dependencies on external services, except `ipapi.co` for geo (and we are open to making that swappable).
- "AI-powered" anything.
- Dark patterns. Anything optimizing for engagement, retention, or conversion.
- Growth hacks. No newsletter modals, no upsell, no waitlists.
- Default values for missing data. Read `CHANGELOG.md` — it ate three days of our life.
- Watchdogs or per-vector timeouts. See above.

## Maybe

- New tier labels or score range tweaks — open an issue with reasoning
- Build steps (we currently have none — adding one is a high bar to clear)
- TypeScript port (not opposed in principle, but the single-file constraint stays)
- Renaming things (open an issue, the old name probably has citation traffic)

## How to contribute

1. Open an issue first if your change is larger than a typo. Avoids wasted work.
2. Fork the repo. Open a PR from your fork.
3. Keep the diff minimal and focused. One thing per PR.
4. Update tests if you touch scoring. Run `npm test` (or open `test/scoring.test.js` in a browser).
5. Update `METHODOLOGY.md` if you touch the scoring engine or contract.
6. Update `CHANGELOG.md` with a one-line entry under the next version header.

## Style

- Vanilla JavaScript. No frameworks. No build tools.
- 2-space indent. Single quotes. Semicolons.
- Comments explain *why*, not *what*. The code already shows *what*.
- Function names describe outcomes, not procedures. `calcScore`, not `processFingerprintData`.

## Hard constraints

- **Single-file demo.** `index.html` must remain runnable from `file://` with no build, no dependencies, no `localhost` server requirement.
- **Separable engine.** `fpa-core.js` must remain importable as an ES module without DOM access.
- **No browser storage.** No `localStorage`, no `sessionStorage`, no IndexedDB, no cookies set by the tool.
- **No new external calls.** `ipapi.co` is the only one. Any addition is a coordinated decision.

## Security disclosures

See `SECURITY.md`. Do not open public issues for security-sensitive findings.

## Code of conduct

Be respectful. Disagree with ideas, not people. We do not maintain a separate CoC document — the rule above is the rule.

## Maintainer note

The fastest way to get a PR merged is to make it look like the PR a thoughtful maintainer would have written themselves. The fastest way to get it stuck is to add scope, frameworks, or "while we are at it" changes.
