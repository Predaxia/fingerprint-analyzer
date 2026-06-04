# Security policy

## Reporting a vulnerability

If you find a bug that affects user safety — anything that could leak data the tool promises to keep local, or anything that lies about the score in a way that could give a user false confidence — please report privately.

**Email:** `security@predaxia.com`
**PGP key:** available on `predaxia.com/contact/`
**Response time:** within 7 days for triage, longer for fixes that need methodology review.

Please do **not** open public GitHub Issues for security-sensitive findings. Public disclosure is welcome after a fix has shipped and at least 30 days have passed since the initial private report, to allow downstream users (self-hosted mirrors, embeds, Tor hidden services) time to update.

## Scope

In scope:
- Information disclosure inside the tool itself (cookies, storage, network calls we did not declare)
- Score manipulation (factors that fire incorrectly, weights that are wrong by design rather than by config)
- Cross-origin leaks via the iframe embed
- Supply-chain risk (the only external call is `ipapi.co` for geo — we will accept patches that make it swappable)

Out of scope:
- Browser-side fingerprinting that the tool surfaces (this is the entire point of the tool)
- The fact that `ipapi.co` sees the user's IP (the tool documents this)
- Generic XSS reports against the demo page that require a malicious operator (if you control the deployment, you do not need an XSS to harm users)

## Coordinated disclosure timeline

| Day | Action |
|---|---|
| 0 | Private report received |
| 0 – 7 | Triage + acknowledgement to reporter |
| 0 – 30 | Patch developed and tested |
| 30 | Patch shipped to `main` and tagged release |
| 30+ | Reporter may publish at any time |
| 60 | Predaxia publishes coordinated disclosure if the reporter has not |

## Hall of fame

Researchers who have contributed responsible disclosures are credited here with their permission. Currently empty — be the first.
