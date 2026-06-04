# Methodology

This document is the citation-grade specification for the Fingerprint Analyzer scoring engine, the 22 vectors it collects, and the HTML/JS contract that defines the runtime surface.

If you are a researcher or journalist referencing this tool, cite this document — not the score. The score is a heuristic derived from the spec below; the spec is the contribution.

---

## 1. Design principles

- **No defaults.** A missing data field is a bug to fix upstream, not a value to fill with "unknown" or "—". The credibility of the tool rests on every displayed field being real.
- **No persistence.** Browser-memory only. No localStorage, no IndexedDB, no cookies, no server-side state. The promise of zero storage is incompatible with persistence.
- **No watchdogs.** A scan that stalls is a collector bug, not an orchestration bug. Watchdogs and per-vector timeouts swallow real errors and were the cause of every false diagnosis in our May 2026 crisis (see CHANGELOG).
- **No silent fallback.** If a collector throws, the result page must surface it, not paper over it.
- **Clamp the output.** No 0, no 100. Perfect numbers are lies.

## 2. The 22 vectors

| # | Label in scanner feed | DATA key(s) | Source API |
|---|---|---|---|
| 01 | Page URL and referrer probe | `url`, `referrer` | `location`, `document.referrer` |
| 02 | User-Agent string | `ua` | `navigator.userAgent` |
| 03 | Platform and architecture | `platform` | `navigator.platform`, `navigator.userAgentData` |
| 04 | Language stack | `languages` | `navigator.languages`, `navigator.language` |
| 05 | Timezone offset | `timezone` | `Intl.DateTimeFormat().resolvedOptions().timeZone` |
| 06 | Canvas fingerprint | `canvas`, `canvasEntropy` | 2D context, deterministic draw + `toDataURL` hash |
| 07 | WebGL renderer and vendor | `webgl`, `webglEntropy` | `WEBGL_debug_renderer_info`, `getSupportedExtensions` |
| 08 | Audio context fingerprint | `audio` | `OfflineAudioContext`, oscillator variance hash |
| 09 | Screen geometry | `screen` | `window.screen` |
| 10 | Window geometry | `window` | `innerWidth/Height`, `outerWidth/Height` |
| 11 | Color depth and DPR | `depth`, `dpr` | `screen.colorDepth`, `devicePixelRatio` |
| 12 | Touch points | `touch` | `navigator.maxTouchPoints` |
| 13 | Hardware concurrency | `cores` | `navigator.hardwareConcurrency` |
| 14 | Device memory | `memory` | `navigator.deviceMemory` (Chromium only) |
| 15 | Battery API state | `battery` | `navigator.getBattery()` (deprecated in Firefox) |
| 16 | Connection type | `connection` | `navigator.connection.effectiveType` |
| 17 | Persistent storage | `storage` | `navigator.storage.estimate()` |
| 18 | Cookies, do-not-track | `cookies`, `dnt` | `navigator.cookieEnabled`, `navigator.doNotTrack` |
| 19 | Fullscreen and visibility | `fullscreen`, `taskbar` | `document.fullscreenElement`, derived |
| 20 | WebRTC ICE leak | `webrtcLeak` | `RTCPeerConnection`, ICE candidate inspection |
| 21 | Public IP and geolocation | `ip`, `city`, `country`, `isp`, `asn` | `ipapi.co/json` |
| 22 | Coherence cross-check | `coherenceMismatch` | Computed: browser timezone vs IP country |

Vector 22 is a **computation**, not a collection. After vectors 5 and 21 complete, we resolve the browser-declared timezone to a country code via the IANA TZ database mapping and compare to the IP-derived country. Mismatch fires the *locale mismatch* signal in scoring.

## 3. Scoring engine V4

V4 replaces the additive scoring of V3 with a multi-factor weighted model. Output is clamped to `[8, 96]`.

### Inputs

| Input | Source |
|---|---|
| Browser family | UA parsing: Chrome, Edge, Firefox, Safari, Brave (detected via `navigator.brave`) |
| Hardening flag | `!cookies && audioBlocked && canvasBlocked && webglMinimal` |
| Canvas entropy | 2-byte hash of canvas pixel sample |
| WebGL entropy | 2-byte hash of `renderer + vendor + supported extensions` |
| VPN detected | 32-keyword scan over ISP + ASN strings: `proton`, `mullvad`, `nord`, `datacenter`, `hosting`, etc. |
| ISP matches VPN brand | `ispMatchesVpn`: ISP name contains a known VPN brand |
| Locale mismatch | `navigator.language` country vs IP country |
| WebRTC leak | Local IP exposed via RTCPeerConnection ICE candidates |

### Weighting (additive, before clamp)

| Factor | Adjustment | Rationale |
|---|---|---|
| Base | `+60` | Average exposed user, starting point |
| Brave browser | `-10` | Default fingerprint randomization |
| Firefox | `-6` | ETP, RFP options often on |
| Safari | `-4` | ITP active, but not as aggressive as Brave |
| Chrome / Edge | `+3` | Telemetry-heavy by default |
| Hardened flag | `-22` | User actively neutralized major vectors |
| VPN detected (clean) | `-8` | Reduces IP-based correlation |
| ISP matches VPN brand | `-3` | Reinforces VPN signal |
| Locale mismatch | `+10` | Sloppy VPN config exposes the user |
| WebRTC leak | `+15` | Defeats VPN entirely on IP-side |
| High canvas entropy | `+4` | Unique pixel signature |
| High WebGL entropy | `+4` | Unique GPU signature |

```
rawScore = sum of all firing factors
score    = max(8, min(96, rawScore))
```

### Output tiers

| Range | Label | Editorial meaning |
|---|---|---|
| 8 – 24 | SOLID | Minimal exposure surface |
| 25 – 49 | MODERATE | Average user surface |
| 50 – 74 | EXPOSED | Easy to follow across sites |
| 75 – 96 | CRITICAL | Fingerprint is essentially a name tag |

### Debug surface

After every scan, `window.__fpaScoreDebug` exposes the full reasoning:

```json
{
  "score": 47,
  "label": "MODERATE",
  "browserFamily": "firefox",
  "hardened": false,
  "canvasEntropy": "4e1a",
  "webglEntropy": "8c93",
  "vpnDetected": true,
  "ispMatchesVpn": true,
  "coherenceMismatch": false,
  "webrtcLeak": false,
  "factors": ["base+60", "firefox-6", "vpn-8", "ispMatch-3"]
}
```

This is the diagnostic surface used during incidents. Never remove it from production builds — without it, future debugging requires re-injection of try/catch wrappers and the cycle that ate three days of our May crisis.

## 4. The HTML/JS contract

This is the section that, had it existed before May 12, 2026, would have prevented the entire crisis documented in CHANGELOG.

Every ID that JavaScript reads or writes **must** exist in the DOM. Removing an item from the visible UI is allowed; removing its ID from the DOM is not. Hide with `style="display:none"` if you must, but keep the element.

### IDs the JS writes to

```
fpa-score-num         span    count-up target
fpa-score-bar         div     progress bar
fpa-score-label       div     tier label (SOLID / EXPOSED / etc.)
fpa-score-sub         div     sub-label (e.g. "22 vectors weighted")
fpa-verdict-text      p       verdict sentence
fpa-scan-duration     span    seconds the build took
fpa-cold-ip           div     public IP
fpa-cold-city         div     city
fpa-cold-isp          div     ISP name
fpa-cold-location     div     formatted location string
fpa-bio-id            div     4-4 hex biometric ID
fpa-behav-time        div     seconds on page
fpa-behav-mouse       div     mouse distance px and cm
fpa-behav-display     div     display setup string
fpa-entries           div     container for collected-data entries
```

### IDs the JS reads from

```
fpa-start-btn         click trigger for startScan()
fpa-scanner           container toggled active during scan
fpa-scanner-feed      scroll target for auto-scroll
fpa-dossier           container toggled active at end of scan
fpa-finale            closing section toggled shown after entries reveal
```

### Contract check protocol

Before merging any markup edit, run a presence check:

```js
const ids = ["fpa-score-num", "fpa-score-bar", /* … */ "fpa-finale"];
ids.forEach(id => {
  if (!document.getElementById(id)) console.error("MISSING:", id);
});
```

If anything is missing, the scan will complete but the dossier will silently break. See CHANGELOG.

## 5. Adding a new vector

1. Append a new entry to the `STEPS` array in `fpa-core.js` with `{ key, label, fn }`.
2. The collector `fn` returns a value or a Promise — the orchestrator awaits it.
3. The collected value is stored under `DATA[key]`.
4. To surface it in the dossier, add a corresponding line in `buildEntries()`.
5. To make it influence the score, add a factor in `calcScore()` with documented rationale.

Do **not** add a default value. Do **not** wrap in try/catch that swallows. Do **not** add a watchdog. If the collector can stall on a real browser, fix the collector.

## 6. Protocol for V5 (proposed)

Not implemented. Open issues with `vNext` label to propose.

- TLS fingerprint via JA3 (requires server-side, currently out of scope)
- Font enumeration (privacy-invasive; deferred until consent flow exists)
- Battery oscillation hash (Firefox killed the API; Chromium-only)
- Sensor fusion (orientation, accelerometer) for mobile

---

> *Cite the methodology, not the score. The score is a heuristic.*
> *The methodology is the contribution.*
