/** Daily candles, cache, bottom math. */
(() => {
  "use strict";

  const L = window.FTB_LIVE;
  if (!L) throw new Error("FTB_LIVE missing — load js/live-format.js first");
  L.sparkFromDex = function sparkFromDex(quote) {
    if (!quote) return [];
    const p = quote.priceUsd;
    if (!Number.isFinite(p) || p <= 0) return [];
    const now = Math.floor(Date.now() / 1000);
    const steps = [
      { ago: 86_400, ch: quote.change24h },
      { ago: 21_600, ch: quote.change6h },
      { ago: 3_600, ch: quote.change1h },
      { ago: 300, ch: quote.change5m },
      { ago: 0, ch: 0 },
    ];
    const out = [];
    for (const s of steps) {
      let c = p;
      if (s.ago > 0) {
        if (!Number.isFinite(s.ch)) continue;
        c = p / (1 + s.ch / 100);
      }
      if (!Number.isFinite(c) || c <= 0) continue;
      out.push({ t: now - s.ago, o: c, h: c, l: c, c, v: 0 });
    }
    return out;
  }

  L.seriesMatchesQuote = function seriesMatchesQuote(series, priceUsd) {
    if (!series?.length || !Number.isFinite(priceUsd) || priceUsd <= 0) return false;
    const last = series[series.length - 1].c;
    if (!Number.isFinite(last) || last <= 0) return false;
    const ratio = last / priceUsd;
    // Daily close and the live tick can diverge. Native WPLS prices are ~1e5 off and still fail.
    return ratio > 0.2 && ratio < 5;
  }

  L.isRealCandleSource = function isRealCandleSource(src) {
    return src === "dex";
  }

  L.isDenseDays = function isDenseDays(series) {
    return (series?.length || 0) >= 14;
  }

  L.scrubStaleCandleCache = function scrubStaleCandleCache() {
    try {
      const drop = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && /^tbc-candles-v[0-9]+:/.test(k) && !k.startsWith(L.LS_PREFIX)) drop.push(k);
      }
      drop.forEach((k) => localStorage.removeItem(k));
    } catch {
      /* private mode */
    }
  }

  L.loadStoredCandles = function loadStoredCandles(assetKey) {
    for (const prefix of L.LS_FALLBACKS) {
      try {
        const raw = localStorage.getItem(prefix + assetKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.days)) continue;
        if (!L.isRealCandleSource(parsed.candleSource)) continue;
        if (!L.isDenseDays(parsed.days)) {
          if (prefix === L.LS_PREFIX) localStorage.removeItem(prefix + assetKey);
          continue;
        }
        return parsed;
      } catch {
        /* try next */
      }
    }
    return null;
  }

  L.saveStoredCandles = function saveStoredCandles(assetKey, payload) {
    if (!payload || !L.isRealCandleSource(payload.candleSource)) return;
    if (!L.isDenseDays(payload.days)) return;
    try {
      localStorage.setItem(
        L.LS_PREFIX + assetKey,
        JSON.stringify({
          days: payload.days || [],
          bottom: payload.bottom,
          candleSource: payload.candleSource,
          candlesAt: payload.candlesAt || Date.now(),
        })
      );
    } catch {
      /* quota / private mode */
    }
  }

  L.loadDexDailyHistory = async function loadDexDailyHistory(assetKey) {
    const data = await L.fetchJson(`data/dex-daily/${assetKey}.json?v=${L.DEX_DAILY_VER}`, {
      tries: 2,
      timeoutMs: 8000,
    });
    const raw = Array.isArray(data?.days) ? data.days : [];
    const bars = raw
      .map((p) => ({
        t: Number(p.t),
        o: Number(p.o),
        h: Number(p.h),
        l: Number(p.l),
        c: Number(p.c),
        v: 0,
      }))
      .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.c) && p.c > 0)
      .sort((a, b) => a.t - b.t);
    return bars;
  }

  L.loadCandlesForMode = async function loadCandlesForMode(assetKey, quote) {
    let days = [];
    try {
      days = await L.loadDexDailyHistory(assetKey);
    } catch (_) {
      days = [];
    }
    if (!(days.length && L.seriesMatchesQuote(days, quote.priceUsd))) days = [];
    return { days, source: days.length ? "dex" : "" };
  }

  /**
   * Price of a daily candle is its low. Open, high, and close are not used.
   * A wick under 15% of that day's close is a bad first print, not a bottom.
   */
  L.candleLow = function candleLow(p) {
    const l = Number(p?.l);
    const c = Number(p?.c);
    if (!(l > 0)) return NaN;
    if (c > 0 && l < c * 0.15) return NaN;
    return l;
  }

  L.findMinIndex = function findMinIndex(series, valueFn) {
    let bestI = 0;
    let best = Infinity;
    for (let i = 0; i < series.length; i++) {
      const v = valueFn(series[i]);
      if (!(v > 0)) continue;
      if (v < best) {
        best = v;
        bestI = i;
      }
    }
    return bestI;
  }

  /**
   * HARD RULE: left edge is the bottom at 0%.
   * Lowest daily low (L) in the last year, so a launch wick does not pin
   * the L.chart. Never start mid/high (bar 0 is forced to 0% in updateChart).
   */
  L.findBottomIndex = function findBottomIndex(series) {
    if (!series?.length) return 0;
    const lastT = Number(series[series.length - 1].t);
    const cutoff = Number.isFinite(lastT) ? lastT - 365 * 86400 : 0;
    const recent = L.findMinIndex(series, (p) =>
      Number(p.t) >= cutoff ? L.candleLow(p) : NaN
    );
    const recentLow = L.candleLow(series[recent]);
    if (recentLow > 0) return recent;
    return L.findMinIndex(series, (p) => L.candleLow(p));
  }

  L.resolveBottomPrice = function resolveBottomPrice(series, bottomIndex) {
    if (!series?.length) return NaN;
    return L.candleLow(series[bottomIndex]);
  }

  /**
   * Keep saved days. A newer bar replaces the same day. Anything older than
   * three years drops. A low inside the window stays until a lower wick prints.
   */
  L.mergeDays = function mergeDays(prev, next) {
    const by = new Map();
    for (const p of prev || []) {
      if (p && Number.isFinite(p.t)) by.set(p.t, p);
    }
    for (const p of next || []) {
      if (p && Number.isFinite(p.t)) by.set(p.t, p);
    }
    const days = [...by.values()].sort((a, b) => a.t - b.t);
    if (!days.length) return days;
    const cutoff = days[days.length - 1].t - L.THREE_YEARS_SEC;
    return days.filter((p) => p.t >= cutoff);
  }

  /** Bottom day → now. First painted bar is 0%. */
  L.chartBars = function chartBars(payload) {
    const days = payload.days || [];
    if (!days.length) return [];
    const i = L.findBottomIndex(days);
    return days.slice(Math.max(0, i));
  }

})();
