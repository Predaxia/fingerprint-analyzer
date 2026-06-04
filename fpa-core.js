/**
 * Fingerprint Analyzer — core scoring engine V4
 *
 * Pure functions. No DOM access.
 * Works as classic <script> (sets window.FPACore) and in Node (module.exports).
 *
 * Methodology: see METHODOLOGY.md
 * Changelog:   see CHANGELOG.md
 * License:     MIT
 *
 * REACTIVE SCORING V4
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && typeof module.exports === "object") {
    module.exports = api;
  }
  if (typeof root !== "undefined") {
    root.FPACore = api;
  }
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this), function () {
  "use strict";

  // ==========================================================================
  // Constants
  // ==========================================================================

  var SCORE_MIN = 8;
  var SCORE_MAX = 96;

  var TIER = {
    SOLID:    { min: 8,  max: 24, label: "SOLID",    verdict: "You present a minimal exposure surface. Stay sharp, stay maintained." },
    MODERATE: { min: 25, max: 49, label: "MODERATE", verdict: "You blend with the average. Easy to track if anyone bothers, but no large signal." },
    EXPOSED:  { min: 50, max: 74, label: "EXPOSED",  verdict: "You are easy to follow across sites. Your fingerprint is distinctive." },
    CRITICAL: { min: 75, max: 96, label: "CRITICAL", verdict: "Your fingerprint is essentially a name tag. Any commercial tracker can follow you." }
  };

  var VPN_KEYWORDS = [
    "proton", "mullvad", "nord", "express", "surfshark", "ivpn", "azire",
    "windscribe", "perfect-privacy", "perfectprivacy", "ovpn", "airvpn",
    "private internet access", "pia", "torguard", "cyberghost", "vyprvpn",
    "hide.me", "hidemyass", "purevpn", "tunnelbear", "zenmate",
    "datacenter", "data center", "hosting", "ovh", "hetzner", "linode",
    "digitalocean", "digital ocean", "amazon", "aws", "google cloud", "gce",
    "azure", "vultr", "scaleway", "leaseweb", "choopa"
  ];

  var VPN_BRANDS = [
    "proton", "mullvad", "nord", "express", "surfshark", "ivpn",
    "windscribe", "pia", "torguard", "cyberghost", "purevpn"
  ];

  // ==========================================================================
  // Helpers
  // ==========================================================================

  function clamp(value, min, max) {
    if (min === undefined) min = SCORE_MIN;
    if (max === undefined) max = SCORE_MAX;
    return Math.max(min, Math.min(max, value));
  }

  function tierFor(score) {
    var keys = Object.keys(TIER);
    for (var i = 0; i < keys.length; i++) {
      var t = TIER[keys[i]];
      if (score >= t.min && score <= t.max) return t;
    }
    return TIER.CRITICAL;
  }

  function detectBrowser(ua, isBrave) {
    if (isBrave) return "brave";
    if (!ua) return "unknown";
    var u = ua.toLowerCase();
    if (u.indexOf("firefox/") !== -1 || u.indexOf("fxios") !== -1) return "firefox";
    if (u.indexOf("edg/") !== -1) return "edge";
    if (u.indexOf("opr/") !== -1 || u.indexOf("opera") !== -1) return "opera";
    if (u.indexOf("chrome/") !== -1) return "chrome";
    if (u.indexOf("safari/") !== -1) return "safari";
    return "unknown";
  }

  function vpnDetected(isp, asn) {
    var haystack = ((isp || "") + " " + (asn || "")).toLowerCase();
    for (var i = 0; i < VPN_KEYWORDS.length; i++) {
      if (haystack.indexOf(VPN_KEYWORDS[i]) !== -1) return true;
    }
    return false;
  }

  function ispMatchesVpn(isp) {
    if (!isp) return false;
    var lower = isp.toLowerCase();
    for (var i = 0; i < VPN_BRANDS.length; i++) {
      if (lower.indexOf(VPN_BRANDS[i]) !== -1) return true;
    }
    return false;
  }

  function localeMismatch(navigatorLanguage, ipCountry) {
    if (!navigatorLanguage || !ipCountry) return false;
    var parts = navigatorLanguage.split("-");
    if (parts.length < 2) return false;
    var langCountry = parts[1].toUpperCase();
    return langCountry !== ipCountry.toUpperCase();
  }

  function isHardened(opts) {
    if (!opts) return false;
    return opts.cookies === false && !!opts.audioBlocked && !!opts.canvasBlocked && !!opts.webglMinimal;
  }

  function shortHash(str) {
    if (!str) return "0000";
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return ("0000" + (h & 0xffff).toString(16)).slice(-4);
  }

  function isHighEntropy(hash) {
    if (!hash || hash === "0000") return false;
    var lowPatterns = ["ffff", "1111", "0001", "abcd"];
    return lowPatterns.indexOf(hash) === -1;
  }

  // ==========================================================================
  // V4 scoring
  // ==========================================================================

  function calcScore(data) {
    data = data || {};
    var factors = [];
    var raw = 60;
    factors.push("base+60");

    var browser = detectBrowser(data.ua, data.brave);
    switch (browser) {
      case "brave":   raw -= 10; factors.push("brave-10"); break;
      case "firefox": raw -= 6;  factors.push("firefox-6"); break;
      case "safari":  raw -= 4;  factors.push("safari-4"); break;
      case "chrome":
      case "edge":    raw += 3;  factors.push(browser + "+3"); break;
    }

    var hardened = isHardened({
      cookies: data.cookies,
      audioBlocked: data.audioBlocked,
      canvasBlocked: data.canvasBlocked,
      webglMinimal: data.webglMinimal
    });
    if (hardened) { raw -= 22; factors.push("hardened-22"); }

    var vpn = vpnDetected(data.isp, data.asn);
    if (vpn) { raw -= 8; factors.push("vpn-8"); }

    var ispMatch = ispMatchesVpn(data.isp);
    if (ispMatch) { raw -= 3; factors.push("ispMatch-3"); }

    var localeBad = localeMismatch(data.navigatorLanguage, data.country);
    if (localeBad) { raw += 10; factors.push("localeMismatch+10"); }

    if (data.webrtcLeak) { raw += 15; factors.push("webrtcLeak+15"); }

    if (isHighEntropy(data.canvasEntropy)) { raw += 4; factors.push("canvasEntropy+4"); }
    if (isHighEntropy(data.webglEntropy))  { raw += 4; factors.push("webglEntropy+4"); }

    var score = clamp(raw);
    var tier = tierFor(score);

    return {
      score: score,
      label: tier.label,
      verdict: tier.verdict,
      debug: {
        score: score,
        rawScore: raw,
        label: tier.label,
        browserFamily: browser,
        hardened: hardened,
        canvasEntropy: data.canvasEntropy || null,
        webglEntropy: data.webglEntropy || null,
        vpnDetected: vpn,
        ispMatchesVpn: ispMatch,
        coherenceMismatch: localeBad,
        webrtcLeak: !!data.webrtcLeak,
        asn: data.asn || null,
        country: data.country || null,
        factors: factors
      }
    };
  }

  // ==========================================================================
  // Export surface
  // ==========================================================================

  return {
    calcScore: calcScore,
    clamp: clamp,
    tierFor: tierFor,
    detectBrowser: detectBrowser,
    vpnDetected: vpnDetected,
    ispMatchesVpn: ispMatchesVpn,
    localeMismatch: localeMismatch,
    isHardened: isHardened,
    shortHash: shortHash,
    isHighEntropy: isHighEntropy,
    TIER: TIER,
    VPN_KEYWORDS: VPN_KEYWORDS,
    VPN_BRANDS: VPN_BRANDS
  };
});
