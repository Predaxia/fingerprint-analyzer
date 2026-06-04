# Changelog

## v1.0.0 — 2026-05-21

Initial public release.

- 22-vector collection
- V4 scoring engine (multi-factor weighted, browser-aware, clamped [8, 96])
- Standalone single-file demo (`index.html`)
- Separable scoring module (`fpa-core.js`)
- Methodology specification with full HTML/JS contract
- Test suite (5 V4 scenarios)
- Post-mortem of the May 12 crisis (below)

## v0.4.0 — 2026-05-12 (internal) — Reactive scoring V4

Replaced the linear additive V3 with the multi-factor V4 model. Brave / Firefox / Safari / Chrome are no longer scored from the same baseline.

## v0.3.x — 2026-04 to 2026-05 — Production hardening

Auto-scroll inside the scanner feed via `fpaScrollToActive` + MutationObserver. Output clamped `[8, 96]` to kill suspicious round numbers. Coherence cross-check between browser timezone and IP country.

## v0.2.x — 2026-03 — Premium build

Real IP, city, ISP, ASN resolved via `ipapi.co` with fallback. Biometric ID generated from canvas + WebGL + audio variance hash. Display setup string built from window/screen/fullscreen state.

## v0.1.x — 2026-02 — Initial premium

22 vectors, 8-item behavior block, V3 scoring.

---

# Post-mortem — May 12, 2026

**The day the tool broke during distribution.**

Documented in detail so it cannot happen again. Read this before touching markup in `index.html` or the snippet in the production deployment.

## What happened

The tool had been performing well. Pinned on the @_Predaxia X account, driving real traffic. During an editorial cleanup, three behavior items deemed *low signal* were removed from the visible UI:

- *Times you switched tabs*
- *Time before you clicked*
- *System clock drift*

The visible result was cleaner. The pinned post stayed live. The tool started serving broken result pages within minutes.

## First symptom

Result page rendered with:

- Score stuck at `00`
- Behavior fields showing `—`
- Finale showing `"built in — seconds"`
- See full collected data dropdown showing nothing on expand

The scan completed normally. The scanner feed scrolled 22/22. Then nothing.

## False diagnoses

We chased four wrong leads before finding the cause.

**Hypothesis 1 — WebGL stall blocking the scan.**
Fix attempted: `safePromise` wrapper with per-vector timeout.
Result: introduced silent failures elsewhere. Removed.

**Hypothesis 2 — Watchdog needed to force `showResults`.**
Fix attempted: 14-second global watchdog.
Result: it fired *during* the scan and stopped collection at vector 01, killing `DATA` before scoring. Catastrophic. Removed.

**Hypothesis 3 — Auto-scroll to verdict was interfering.**
Fix attempted: removed the scroll.
Result: no change to the underlying bug. The scroll was never the cause. Reverted.

**Hypothesis 4 — Fill missing `DATA` fields with default values.**
Result: rejected at design review. Defaults would break the editorial premise of the tool (no defaults, no fallback strings). Never shipped.

## Root cause

The HTML markup and the JavaScript were out of sync.

Removing tabs / hover / clock items from the visible UI also removed the underlying DOM elements with IDs `fpa-behav-tabs`, `fpa-behav-hover`, `fpa-behav-clock`. But the JavaScript still contained calls like:

```js
document.getElementById("fpa-behav-tabs").textContent = data.tabs;
```

With the element `null`, `.textContent` threw a `TypeError`. The error propagated up through `fillBehavior`, which crashed silently. Everything after that point in `showResults` — `animateScore`, `buildEntries`, the finale reveal — **never executed**.

Three lines deleted from the markup brought down the entire result page. There was no error visible to the user, no error visible in the scan, no Sentry, no log. Just `00` and dashes.

## Confirmation

A `try/catch` wrapper was temporarily added around the `showResults` body, exposing `window.__fpaCrash`. On the next scan, the exception payload identified the exact line and the missing element. The wrapper was removed once the diagnosis was confirmed (see Rule 4 below).

## The fix

Reinjected the tabs / hover / clock items into the markup with `style="display:none"`. The DOM has the elements. The JavaScript finds them. `fillBehavior` completes. `animateScore` runs. The entire result page populates correctly.

Removed all the `safePromise`, `fpaRaceTimeout`, and watchdog pollution introduced during the false-diagnosis phase. The tool is now in its minimum-stable state.

## Cost of the crisis

- Several hours of credibility loss while the pinned X post drove traffic to a visibly broken tool
- Multiple regressions introduced and undone, each saved to production with cache purges
- Lesson absorbed: **visible edits to result page markup require a JS contract check, every time**

## Hard rules born from this

Every one of these was violated at some point during the crisis. None of them again.

**Rule 1.** Never remove a DOM element with an FPA ID without first checking the JS. If the JS still references it, the result page will silently crash.

**Rule 2.** Never add a watchdog or per-vector timeout to the scan. The scan must run to completion. If it stalls on a real browser, the bug is in the collector, not in the orchestration.

**Rule 3.** Never fill a missing DATA field with a default value. The whole credibility of the tool rests on showing real data. If a field is empty, the bug is upstream — fix it.

**Rule 4.** Never leave debug wrappers (`try/catch` logging to `window.__fpaCrash`) in production. They distort the surface area for future debugging.

**Rule 5.** Never modify the engine without first reading the current state. Use the markers in `fpa-core.js` (`REACTIVE SCORING V4`, `var STEPS`, `function fpaScrollToActive`, `FEED OBSERVER`, `function showResults(score, duration)`) as a checklist.

**Rule 6.** Never deploy a markup change without running the contract check from `METHODOLOGY.md` § 4.

**Rule 7.** Never test in a Claude-controlled browser. Its tabs are saturated with Cloudflare, Search Console, PageSpeed — the scan stalls. Real testing happens on a clean private window.

**Rule 8.** Never trust an editorial cleanup that touches the result page DOM without re-verifying the entire scan-to-result flow.

---

> *The line between a working credibility tool and a broken one that destroys credibility instead is thin. This document exists so the line gets thicker.*
