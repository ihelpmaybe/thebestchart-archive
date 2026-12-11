/** Shared state, formatting, DOM text. */
(() => {
  "use strict";

  const L = (window.FTB_LIVE = window.FTB_LIVE || {});
  const ASSETS = window.FTB_ASSETS;
  if (!ASSETS || !ASSETS.HEX) {
    throw new Error("FTB_ASSETS missing — load js/assets.js before live modules");
  }
  if (!L.ASSETS) L.ASSETS = ASSETS;
  L.TARGET_MULTIPLE ??= 10000;
  L.REFRESH_MS ??= 45_000;
  L.CANDLE_TTL_MS ??= 5 * 60_000;
  L.DEX_DAILY_VER ??= "12";
  L.THREE_YEARS_SEC ??= 3 * 365 * 86400;
  L.SITE ??= "ihelpmaybe.github.io";
  L.REVEAL_MS ??= 4000;
  L.LS_PREFIX ??= "tbc-candles-v12:";
  L.LS_FALLBACKS ??= ["tbc-candles-v12:"];
  L.current ??= "HEX";
  L.timer ??= 0;
  L.shareMode ??= "today";
  L.loadGen ??= 0;
  L.cache ??= new Map();
  L.imgCache ??= new Map();
  L.candleInflight ??= new Set();
  L.chart ??= null;
  L.candleSeries ??= null;
  L.areaSeries ??= null;
  L.revealGen ??= 0;
  L.revealTimer ??= 0;
  L.revealActive ??= false;
  L.lastRevealSig ??= "";
  L.lastPinBars ??= 0;
  L.revealPane ??= null;
  L.$ = (id) => document.getElementById(id);

  L.sleep = function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  L.fmtPrice = function fmtPrice(n) {
    if (!Number.isFinite(n) || n <= 0) return "—";
    if (n >= 1) return "$" + n.toLocaleString(undefined, { maximumFractionDigits: 4 });
    if (n >= 0.01) return "$" + n.toFixed(4);
    // Keep micro prices compact so the masthead does not wrap/bounce.
    if (n >= 0.0001) return "$" + n.toFixed(7).replace(/0+$/, "").replace(/\.$/, "");
    if (n >= 1e-7) return "$" + n.toFixed(9).replace(/0+$/, "").replace(/\.$/, "");
    return "$" + n.toExponential(2);
  }

  L.fmtPct = function fmtPct(n, digits = 2) {
    if (!Number.isFinite(n)) return "—";
    const sign = n > 0 ? "+" : "";
    return sign + n.toFixed(digits) + "%";
  }

  /** Axis / crosshair — short % ticks, no 0.00000000 junk. */
  L.fmtAxisPct = function fmtAxisPct(n) {
    if (!Number.isFinite(n)) return "";
    if (Math.abs(n) < 0.5) return "0%";
    const sign = n > 0 ? "+" : n < 0 ? "" : "";
    const rounded = Math.round(n);
    return (rounded > 0 ? "+" : "") + rounded + "%";
  }

  L.PCT_PRICE_FORMAT = {
    type: "custom",
    formatter: L.fmtAxisPct,
    minMove: 1,
  };

  L.fmtMult = function fmtMult(n) {
    if (!Number.isFinite(n) || n <= 0) return "—";
    if (n >= 100) return n.toFixed(0) + "x";
    if (n >= 10) return n.toFixed(1) + "x";
    return n.toFixed(2) + "x";
  }

  L.MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

  /** Daily bar time is a UTC day. Show that calendar day, not the viewer's local shift. */
  L.fmtDay = function fmtDay(unix) {
    const t = Number(unix);
    if (!Number.isFinite(t) || t <= 0) return "—";
    const d = new Date(t * 1000);
    return `${d.getUTCDate()} ${L.MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }

  L.bottomFact = function bottomFact(series) {
    if (!series?.length) return { price: NaN, time: 0 };
    const i = L.findBottomIndex(series);
    return {
      price: L.resolveBottomPrice(series, i),
      time: Number(series[i]?.t) || 0,
    };
  }

  L.atlLine = function atlLine(price, time) {
    return `ALL-TIME LOW ${L.fmtPrice(price)} · ${L.fmtDay(time)}`;
  }

  L.safeHttps = function safeHttps(url) {
    try {
      const u = new URL(String(url || ""), location.href);
      if (u.protocol === "https:") return u.href;
    } catch (_) {
      /* ignore */
    }
    return "";
  }

  L.setStatus = function setStatus(text, state = "ok") {
    const el = L.$("status");
    if (!el) return;
    el.dataset.state = state;
    el.textContent = text;
  }

  /** Build status with optional trailing https link (no HTML strings). */
  L.setStatusLive = function setStatusLive(parts, href, linkText, state = "ok") {
    const el = L.$("status");
    if (!el) return;
    el.dataset.state = state;
    el.replaceChildren();
    for (const part of parts) {
      if (part && typeof part === "object" && part.strong) {
        const s = document.createElement("strong");
        s.textContent = part.strong;
        el.appendChild(s);
      } else {
        el.appendChild(document.createTextNode(String(part ?? "")));
      }
    }
    const safe = L.safeHttps(href);
    if (safe && linkText) {
      el.appendChild(document.createTextNode(" "));
      const a = document.createElement("a");
      a.href = safe;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = linkText;
      el.appendChild(a);
    }
  }

  L.setText = function setText(id, text) {
    const el = L.$(id);
    if (el) el.textContent = text;
  }

})();
