# Fingerprint Analyzer

**What a tracker learns about you in 8 seconds, in your browser, with no backend.**

For journalists, lawyers, NGOs, activists, and anyone who has ever wondered why "incognito" is not enough. Runs locally. Collects nothing. Shows you what every site you visit could already know.

→ Try it live · Read the methodology · See the post-mortem

---

## Why this exists

`amiunique.org` answers *am I unique*. `coveryourtracks.eff.org` answers *am I trackable*. Both are excellent. Neither **scores** the surface, and neither is open source in a form you can self-host or audit line-by-line.

The Fingerprint Analyzer runs 22 vectors against your browser, hashes the high-entropy ones, cross-checks your declared timezone against your IP-derived country, looks for WebRTC leaks, weighs the result through a multi-factor model that reacts to who is actually scanning, and gives you a single number between 8 and 96.

Then it shows you the data. All of it. The IP you thought your VPN was hiding. The GPU string that survives every "private window" you've ever opened. The audio context hash that follows you across continents.

No accounts. No cookies. No telemetry. No CDN call. The page works offline once loaded. The result is yours.

## What it does

### The 22 vectors

| # | Vector | What it reveals |
|---|---|---|
| 01 | URL & referrer | Where you came from |
| 02 | User-Agent | Browser, OS, version |
| 03 | Platform | Mac / Win / Linux / mobile |
| 04 | Language stack | Declared locales (vs IP country) |
| 05 | Timezone offset | Real or VPN-spoofed |
| 06 | Canvas fingerprint | 2-byte hash of pixel sample |
| 07 | WebGL renderer/vendor | GPU signature |
| 08 | Audio context | Audio variance hash |
| 09 | Screen geometry | Display dimensions |
| 10 | Window geometry | Inner / outer / scrollbar |
| 11 | Color depth & DPR | Pixel ratio |
| 12 | Touch points | Touchscreen surface area |
| 13 | Hardware concurrency | CPU cores |
| 14 | Device memory | RAM (where exposed) |
| 15 | Battery API | Charge state |
| 16 | Connection type | Network class |
| 17 | Persistent storage | Cookies, localStorage, IndexedDB |
| 18 | Cookies / DNT | Tracking preferences |
| 19 | Fullscreen / visibility | Active window state |
| 20 | WebRTC ICE leak | Real local IP through VPN |
| 21 | Public IP + geo (ipapi.co) | City, country, ISP, ASN |
| 22 | Coherence check | Timezone-vs-country mismatch |

Vector 22 is not a collection — it is a cross-check. If your browser claims `Europe/Paris` but your IP resolves to `JP`, the engine fires the *locale mismatch* signal: classic sign of a misconfigured VPN.

### The V4 scoring engine

Linear additive scoring (V3) gave every browser the same starting line. A hardened Brave user on Mullvad got the same baseline as a stock Chrome user with no VPN. V4 fixes that.

```
base                        +60
brave browser               -10
firefox                      -6
safari                       -4
chrome / edge                +3
hardened flag (cookies+audio+canvas+webgl neutralized)
                            -22
vpn detected (clean asn)     -8
isp matches vpn brand        -3
locale mismatch             +10
webrtc leak                 +15
high canvas entropy          +4
high webgl entropy           +4

final = clamp(sum, 8, 96)
```

| Range | Label | Meaning |
|---|---|---|
| 8 – 24 | SOLID | Minimal exposure surface |
| 25 – 49 | MODERATE | Average user surface |
| 50 – 74 | EXPOSED | Easy to follow across sites |
| 75 – 96 | CRITICAL | Fingerprint is essentially a name tag |

The 8 floor exists because perfect anonymity is a lie even hardened setups don't deserve. The 96 ceiling exists because there is always one more edge factor we did not see. Round numbers are suspicious — clamping is honest.

Full debug surface exposed at `window.__fpaScoreDebug` after every scan: which factors fired, which did not, ASN, country, every flag.

## Run it

### Standalone (zero dependencies)

```bash
git clone https://github.com/Predaxia/fingerprint-analyzer.git
cd fingerprint-analyzer
open index.html       # macOS
xdg-open index.html   # Linux
start index.html      # Windows
```

That is it. No build step. No npm install. Single HTML file with vanilla JavaScript and inline CSS. Open it from a USB key. Host it on a Tor hidden service. Mirror it onto an internal corporate network. It does not care.

### Embed via iframe

```html
<iframe
  src="https://predaxia.github.io/fingerprint-analyzer/"
  width="100%" height="900"
  frameborder="0"
  title="Fingerprint Analyzer">
</iframe>
```

### Use the scoring engine in your own code

```js
import { calcScore } from "./fpa-core.js";

const data = collectYourOwnVectors();
const result = calcScore(data);
// { score: 67, label: "EXPOSED", verdict: "...", debug: {...} }
```

See `examples/` for full integrations.

## What this is not

- **Not a privacy product.** It does not protect you. It tells you the size of the target on your back.
- **Not a pen-test tool.** The fingerprint surface it measures is exactly what any commercial tracker can read; nothing here is novel exploitation.
- **Not a vendor pitch.** Predaxia tests the tools it recommends, refuses the ones it doesn't, and never accepts payment for placement.

## Privacy by design

```
no account · no email · no cookies · no analytics · no telemetry
no cdn call (except ipapi.co for geo, which can be self-hosted)
no server-side state · no localStorage · no tracking
```

Every collected value lives in browser memory until you close the tab. The promise of zero storage is incompatible with persistence. If you want to keep your result, copy or print it.

## Citing the methodology

Researchers, journalists, students — please cite the methodology, not the score. The score is a heuristic. The methodology (V4 engine, 22-vector list, coherence check, clamp rationale) is the contribution.

See `METHODOLOGY.md` for the citation-grade version with engine weights, contract specification, and protocol for adding new vectors.

## Contributing

Narrow contributions welcome. Read `CONTRIBUTING.md` before opening a PR. The single-file constraint is non-negotiable. The "no defaults, no fallback strings" rule is non-negotiable (see `CHANGELOG.md` — May 2026 crisis).

## Security disclosure

Bug that affects user safety? Email `security@predaxia.com`. PGP key on the main site. Please do not open public issues for security-sensitive findings.

## About Predaxia

Predaxia is an independent OPSEC publication for civilians. We test tools under real conditions, document field failures, and write for people whose privacy is not theoretical.

predaxia.com · Newsletter · Glossary (222 terms)

## License

MIT — see `LICENSE`. Use it, fork it, host it, modify it, ship it. Attribution appreciated, not required.

---

> There is no perfect setup. Anyone selling you perfect is selling fear.
> The goal is simple: make yourself a harder target than the person next to you.
