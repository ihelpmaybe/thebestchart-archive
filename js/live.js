/**
 * Live from-the-bottom chart — DexScreener primary, GeckoTerminal candle backup.
 * No analytics. No wallets collected. Public market GETs only.
 */
(() => {
  "use strict";

  const TARGET_MULTIPLE = 10000;
  const OHLCV_DAY_PAGE = 1000; // Gecko page size
  const OHLCV_DAY_PAGES = 6; // up to ~6000 daily bars ≈ ATL history
  const REFRESH_MS = 45_000;
  const CANDLE_TTL_MS = 5 * 60_000;
  const SITE = "ihelpmaybe.github.io";
  const ASSETS = {
    HEX: {
      symbol: "HEX",
      label: "HEX",
      subtitle: "HEX · FROM THE BOTTOM",
      token: "0x2b591e99afe9f32eaa6214f7b7629768c40eeb39",
      pool: "0xf1f4ee610b2babb05c635f726ef8b0c568c8dc65",
      chain: "pulsechain",
      upCopy: "HEX IS UP",
      downCopy: "HEX IS DOWN",
      shareTitleUp: "HEX IS UP",
      shareTitleDown: "HEX IS DOWN",
      tagline: "FROM THE BOTTOM",
      theme: "hex",
      logo: "assets/hex-3d-token-v5.webp",
      dexUrl: "https://dexscreener.com/pulsechain/0xf1f4ee610b2babb05c635f726ef8b0c568c8dc65",
    },
    eHEX: {
      symbol: "eHEX",
      label: "eHEX",
      subtitle: "BRIDGED HEX · FROM THE BOTTOM",
      token: "0x57fde0a71132198bbec939b98976993d8d89d225",
      pool: "0xf0ea3efe42c11c8819948ec2d3179f4084863d3f",
      chain: "pulsechain",
      upCopy: "eHEX IS CLIMBING",
      downCopy: "eHEX IS COOLING",
      shareTitleUp: "eHEX IS CLIMBING",
      shareTitleDown: "eHEX IS COOLING",
      tagline: "FROM THE BOTTOM",
      theme: "ehex",
      logo: "assets/hex-3d-token-v5.webp",
      dexUrl: "https://dexscreener.com/pulsechain/0xf0ea3efe42c11c8819948ec2d3179f4084863d3f",
    },
    PLS: {
      symbol: "PLS",
      label: "PLS",
      subtitle: "PULSECHAIN · FROM THE BOTTOM",
      token: "0xa1077a294dde1b09bb078844df40758a5d0f9a27",
      pool: "0xe56043671df55de5cdf8459710433c10324de0ae",
      chain: "pulsechain",
      // Gecko treats DAI as pool base on this pair — WPLS is quote
      ohlcvSide: "quote",
      upCopy: "PLS IS PULSING",
      downCopy: "PLS IS COOLING",
      shareTitleUp: "PLS IS PULSING",
      shareTitleDown: "PLS IS COOLING",
      tagline: "FROM THE BOTTOM",
      theme: "pls",
      logo: "assets/hex-3d-token-v5.webp",
      dexUrl: "https://dexscreener.com/pulsechain/0xe56043671df55de5cdf8459710433c10324de0ae",
    },
    PLSX: {
      symbol: "PLSX",
      label: "PLSX",
      subtitle: "PULSEX · FROM THE BOTTOM",
      token: "0x95b303987a60c71504d99aa1b13b4da07b0790ab",
      pool: "0x1b45b9148791d3a104184cd5dfe5ce57193a3ee9",
      chain: "pulsechain",
      upCopy: "PLSX IS UP",
      downCopy: "PLSX IS DOWN",
      shareTitleUp: "PLSX IS UP",
      shareTitleDown: "PLSX IS DOWN",
      tagline: "FROM THE BOTTOM",
      theme: "plsx",
      logo: "assets/hex-3d-token-v5.webp",
      dexUrl: "https://dexscreener.com/pulsechain/0x1b45b9148791d3a104184cd5dfe5ce57193a3ee9",
    },
    INC: {
      symbol: "INC",
      label: "INC",
      subtitle: "INCENTIVE · FROM THE BOTTOM",
      token: "0x2fa878ab3f87cc1c9737fc071108f904c0b0c95d",
      pool: "0xf808bb6265e9ca27002c0a04562bf50d4fe37eaa",
      chain: "pulsechain",
      upCopy: "INC IS UP",
      downCopy: "INC IS DOWN",
      shareTitleUp: "INC IS UP",
      shareTitleDown: "INC IS DOWN",
      tagline: "FROM THE BOTTOM",
      theme: "inc",
      logo: "assets/hex-3d-token-v5.webp",
      dexUrl: "https://dexscreener.com/pulsechain/0xf808bb6265e9ca27002c0a04562bf50d4fe37eaa",
    },
    pDAI: {
      symbol: "pDAI",
      label: "pDAI",
      subtitle: "MEME · FROM THE BOTTOM",
      token: "0x75c84ca7ec3f14e4f53acabf6edd628cd1b22bc1",
      pool: "0x25687d10560849173d3bcce0f67ec930517f35d4",
      chain: "pulsechain",
      upCopy: "pDAI IS UP",
      downCopy: "pDAI IS DOWN",
      shareTitleUp: "pDAI IS UP",
      shareTitleDown: "pDAI IS DOWN",
      tagline: "FROM THE BOTTOM",
      theme: "pdai",
      logo: "assets/hex-3d-token-v5.webp",
      dexUrl: "https://dexscreener.com/pulsechain/0x25687d10560849173d3bcce0f67ec930517f35d4",
    },
    pCOCK: {
      symbol: "pCOCK",
      label: "pCOCK",
      subtitle: "MEME · FROM THE BOTTOM",
      token: "0xc10a4ed9b4042222d69ff0b374eddd47ed90fc1f",
      // Main WPLS pair (DexScreener face) — not the thinner secondary pool
      pool: "0x03250e1f707e9fb1cd41b8c2696c0e8eab5b42de",
      chain: "pulsechain",
      upCopy: "pCOCK IS UP",
      downCopy: "pCOCK IS DOWN",
      shareTitleUp: "pCOCK IS UP",
      shareTitleDown: "pCOCK IS DOWN",
      tagline: "FROM THE BOTTOM",
      theme: "pcock",
      logo: "assets/hex-3d-token-v5.webp",
      dexUrl: "https://dexscreener.com/pulsechain/0x03250e1f707e9fb1cd41b8c2696c0e8eab5b42de",
    },
    ProveX: {
      symbol: "PRVX",
      label: "PRVX",
      subtitle: "PROVEX · FROM THE BOTTOM",
      token: "0xf6f8db0aba00007681f8faf16a0fda1c9b030b11",
      pool: "0x7f681a5ad615238357ba148c281e2eaefd2de55a",
      chain: "pulsechain",
      upCopy: "PRVX IS PROVING IT",
      downCopy: "PRVX IS PROVING PATIENCE",
      shareTitleUp: "PRVX IS PROVING IT",
      shareTitleDown: "PRVX IS PROVING PATIENCE",
      tagline: "THE PROOF FROM THE LOW",
      cycleKicker: "PRVX PROOF METER",
      theme: "provex",
      // Pair is PRVX/eUSDC — Gecko base is the stable; PRVX is quote
      ohlcvSide: "quote",
      logo: "assets/hex-3d-token-v5.webp",
      dexUrl: "https://dexscreener.com/pulsechain/0x7f681a5ad615238357ba148c281e2eaefd2de55a",
    },
  };

  let current = "HEX";
  let timer = 0;
  let shareMode = "today";
  let loadGen = 0;
  /** @type {Map<string, any>} */
  const cache = new Map();
  /** @type {Map<string, HTMLImageElement>} */
  const imgCache = new Map();
  /** @type {Set<string>} */
  const candleInflight = new Set();

  let chart = null;
  let candleSeries = null;
  let areaSeries = null;
  let revealGen = 0;
  let revealTimer = 0;
  let revealActive = false;
  let lastRevealSig = "";
  let lastPinBars = 0;
  /** @type {HTMLElement | null} */
  let revealPane = null;

  /** Line wipe only — scale/data already final. */
  const REVEAL_MS = 4000;

  const $ = (id) => document.getElementById(id);

  function plotPaneEl() {
    const host = $("chart-host");
    if (!host) return null;
    const cells = host.querySelectorAll(".tv-lightweight-charts table tr:first-child > td");
    // [left % scale | plot pane]
    if (cells.length >= 2) return /** @type {HTMLElement} */ (cells[1]);
    return /** @type {HTMLElement | null} */ (cells[0] || null);
  }

  function clearRevealClip() {
    if (revealPane) {
      revealPane.style.transition = "";
      revealPane.style.clipPath = "";
      revealPane = null;
    }
  }

  function stopReveal() {
    revealGen += 1;
    revealActive = false;
    if (revealTimer) {
      window.clearTimeout(revealTimer);
      revealTimer = 0;
    }
    clearRevealClip();
  }

  /** First bar flush left, last bar flush right — every paint. */
  function pinSeriesToEdges(barCount) {
    if (!chart || !(barCount > 0)) return;
    lastPinBars = barCount;
    const ts = chart.timeScale();
    const w = Math.max(1, ts.width() || $("chart-host")?.clientWidth || 1);
    const span = Math.max(1, barCount - 1);
    // Few bars (PLSX = 5 from ATL) otherwise sit as a short stub mid/right of the pane.
    ts.applyOptions({
      fixLeftEdge: true,
      fixRightEdge: true,
      rightOffset: 0,
      minBarSpacing: 0.001,
      barSpacing: w / span,
      lockVisibleTimeRangeOnResize: true,
    });
    try {
      ts.setVisibleLogicalRange({ from: 0, to: span });
    } catch (_) {
      try {
        ts.fitContent();
      } catch (__) {
        /* ignore */
      }
    }
  }

  /**
   * Full series + final scale first (line hidden).
   * Wipe left→right on the plot pane only — %/scale already final.
   */
  function revealLineLeftToRight(barCount) {
    stopReveal();
    const gen = revealGen;
    const pane = plotPaneEl();
    if (!pane || !areaSeries) {
      areaSeries?.applyOptions({ lastValueVisible: true, priceLineVisible: true });
      return;
    }

    pinSeriesToEdges(barCount);

    revealActive = true;
    revealPane = pane;
    areaSeries.applyOptions({ lastValueVisible: false, priceLineVisible: false });

    // Hide plot; left % scale stays visible. Wipe always begins at pane left (0).
    pane.style.transition = "none";
    pane.style.clipPath = "inset(0 100% 0 0)";
    void pane.offsetWidth;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (gen !== revealGen) return;
        pinSeriesToEdges(barCount);
        pane.style.transition = `clip-path ${REVEAL_MS}ms linear`;
        pane.style.clipPath = "inset(0 0% 0 0)";
      });
    });

    revealTimer = window.setTimeout(() => {
      if (gen !== revealGen) return;
      revealTimer = 0;
      clearRevealClip();
      pinSeriesToEdges(barCount);
      areaSeries.applyOptions({ lastValueVisible: true, priceLineVisible: true });
      revealActive = false;
    }, REVEAL_MS + 60);
  }

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function fmtPrice(n) {
    if (!Number.isFinite(n) || n <= 0) return "—";
    if (n >= 1) return "$" + n.toLocaleString(undefined, { maximumFractionDigits: 4 });
    if (n >= 0.01) return "$" + n.toFixed(4);
    if (n >= 0.0001) return "$" + n.toFixed(6);
    return "$" + n.toPrecision(4);
  }

  function fmtPct(n, digits = 2) {
    if (!Number.isFinite(n)) return "—";
    const sign = n > 0 ? "+" : "";
    return sign + n.toFixed(digits) + "%";
  }

  /** Axis / crosshair — short % ticks, no 0.00000000 junk. */
  function fmtAxisPct(n) {
    if (!Number.isFinite(n)) return "";
    if (Math.abs(n) < 0.5) return "0%";
    const sign = n > 0 ? "+" : n < 0 ? "" : "";
    const rounded = Math.round(n);
    return (rounded > 0 ? "+" : "") + rounded + "%";
  }

  const PCT_PRICE_FORMAT = {
    type: "custom",
    formatter: fmtAxisPct,
    minMove: 1,
  };

  function fmtMult(n) {
    if (!Number.isFinite(n) || n <= 0) return "—";
    if (n >= 100) return n.toFixed(0) + "x";
    if (n >= 10) return n.toFixed(1) + "x";
    return n.toFixed(2) + "x";
  }

  function setStatus(text, state = "ok") {
    const el = $("status");
    if (!el) return;
    el.dataset.state = state;
    el.innerHTML = text;
  }

  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  async function fetchJson(url, { tries = 2, timeoutMs = 8000 } = {}) {
    let lastErr;
    for (let i = 0; i < tries; i++) {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          cache: "no-store",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: ctrl.signal,
        });
        if (res.status === 402 || res.status === 403) {
          throw new Error(res.status + " unavailable");
        }
        if (res.status === 429 || res.status === 503) {
          lastErr = new Error(res.status + " rate limit");
          await sleep(500 + i * 600);
          continue;
        }
        if (!res.ok) throw new Error(res.status + " " + url);
        return await res.json();
      } catch (err) {
        lastErr = err;
        if (i < tries - 1) await sleep(250 + i * 400);
      } finally {
        window.clearTimeout(timer);
      }
    }
    throw lastErr || new Error("fetch failed");
  }

  async function loadQuote(asset) {
    const data = await fetchJson(
      `https://api.dexscreener.com/latest/dex/pairs/${asset.chain}/${asset.pool}`,
      { tries: 2, timeoutMs: 6000 }
    );
    const pair = data.pair || (data.pairs && data.pairs[0]);
    if (!pair) throw new Error("no pair for " + asset.symbol);
    const pc = pair.priceChange || {};
    return {
      priceUsd: Number(pair.priceUsd),
      change5m: Number(pc.m5),
      change1h: Number(pc.h1),
      change6h: Number(pc.h6),
      change24h: Number(pc.h24),
      url: pair.url || asset.dexUrl,
      source: "dexscreener",
    };
  }

  /** Coarse path from Dex % windows — instant chart, no Gecko wait. */
  function sparkFromDex(quote) {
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

  function mapOhlcv(list) {
    return list
      .map((row) => ({
        t: row[0],
        o: Number(row[1]),
        h: Number(row[2]),
        l: Number(row[3]),
        c: Number(row[4]),
        v: Number(row[5]),
      }))
      .filter((p) => Number.isFinite(p.c) && p.c > 0)
      .reverse();
  }

  function seriesMatchesQuote(series, priceUsd) {
    if (!series?.length || !Number.isFinite(priceUsd) || priceUsd <= 0) return false;
    const last = series[series.length - 1].c;
    if (!Number.isFinite(last) || last <= 0) return false;
    const ratio = last / priceUsd;
    return ratio > 0.75 && ratio < 1.3;
  }

  function isRealCandleSource(src) {
    return src === "paprika" || src === "gecko";
  }

  function isDenseDays(series) {
    return (series?.length || 0) >= 14;
  }

  const LS_PREFIX = "tbc-candles-v9:";
  const LS_FALLBACKS = [
    "tbc-candles-v9:",
    "tbc-candles-v8:",
    "tbc-candles-v7:",
    "tbc-candles-v6:",
    "tbc-candles-v5:",
    "tbc-candles-v4:",
  ];

  /** One Gecko history walk at a time — parallel tab loads were 429ing everything but HEX. */
  let geckoChain = Promise.resolve();
  function withGeckoLock(fn) {
    const run = geckoChain.then(fn, fn);
    geckoChain = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  function loadStoredCandles(assetKey) {
    for (const prefix of LS_FALLBACKS) {
      try {
        const raw = localStorage.getItem(prefix + assetKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.days)) continue;
        if (!isRealCandleSource(parsed.candleSource)) continue;
        if (!isDenseDays(parsed.days)) {
          if (prefix === LS_PREFIX) localStorage.removeItem(prefix + assetKey);
          continue;
        }
        if (prefix !== LS_PREFIX) saveStoredCandles(assetKey, parsed);
        return parsed;
      } catch {
        /* try next */
      }
    }
    return null;
  }

  function saveStoredCandles(assetKey, payload) {
    if (!payload || !isRealCandleSource(payload.candleSource)) return;
    if (!isDenseDays(payload.days)) return;
    try {
      localStorage.setItem(
        LS_PREFIX + assetKey,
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

  function mapPaprikaRows(rows) {
    if (!Array.isArray(rows)) return [];
    return rows
      .map((row) => {
        const tOpen = row.time_open || row.timeOpen || row.timestamp;
        const t = typeof tOpen === "number" ? tOpen : Math.floor(Date.parse(tOpen) / 1000);
        return {
          t,
          o: Number(row.open),
          h: Number(row.high),
          l: Number(row.low),
          c: Number(row.close),
          v: Number(row.volume || 0),
        };
      })
      .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.c) && p.c > 0)
      .sort((a, b) => a.t - b.t);
  }

  /** DexPaprika first (keyless). Falls through on 402/403/empty. */
  async function loadPaprikaOhlcv(asset, interval, start) {
    const url =
      `https://api.dexpaprika.com/networks/${asset.chain}/pools/${asset.pool}/ohlcv` +
      `?start=${encodeURIComponent(start)}&interval=${encodeURIComponent(interval)}`;
    const data = await fetchJson(url, { tries: 1, timeoutMs: 5000 });
    const rows = Array.isArray(data) ? data : data?.data || data?.ohlcv || [];
    return mapPaprikaRows(rows);
  }

  /** One Gecko OHLCV page. Optional beforeTs (unix sec) walks older history. */
  async function loadGeckoOhlcvPage(asset, side, limit, beforeTs) {
    let url =
      `https://api.geckoterminal.com/api/v2/networks/${asset.chain}/pools/` +
      `${asset.pool}/ohlcv/day?aggregate=1&limit=${limit}` +
      `&currency=usd&token=${encodeURIComponent(side)}`;
    if (beforeTs) url += `&before_timestamp=${beforeTs}`;
    const data = await fetchJson(url, { tries: 2, timeoutMs: 12000 });
    const list = data?.data?.attributes?.ohlcv_list;
    if (!Array.isArray(list) || !list.length) return [];
    return mapOhlcv(list);
  }

  /** Daily history only — page back until empty / cap so the left edge is the ATL. */
  async function loadGeckoDailyHistory(asset, priceUsd) {
    const preferred = asset.ohlcvSide || "base";
    const sides = asset.ohlcvSide
      ? [preferred]
      : [preferred, preferred === "base" ? "quote" : "base"];

    for (const side of sides) {
      const byT = new Map();
      let beforeTs = 0;
      for (let page = 0; page < OHLCV_DAY_PAGES; page++) {
        let chunk = [];
        try {
          chunk = await loadGeckoOhlcvPage(
            asset,
            side,
            OHLCV_DAY_PAGE,
            beforeTs || undefined
          );
        } catch (_) {
          // Rate limit on later pages — keep the bars we already have
          break;
        }
        if (!chunk.length) break;
        const sizeBefore = byT.size;
        for (const bar of chunk) byT.set(bar.t, bar);
        const oldest = Math.min(...chunk.map((p) => p.t));
        // Gecko often returns ~180/page, not 1000 — keep walking older until stuck
        if (!oldest || oldest === beforeTs || byT.size === sizeBefore) break;
        beforeTs = oldest;
        await sleep(400);
      }
      const series = [...byT.values()].sort((a, b) => a.t - b.t);
      if (series.length && seriesMatchesQuote(series, priceUsd)) {
        asset.ohlcvSide = side;
        return series;
      }
    }
    return [];
  }

  /** Daily candles only. Gecko first (paged); Paprika fallback if empty. */
  async function loadCandlesForMode(asset, priceUsd) {
    let source = "";
    let days = await loadGeckoDailyHistory(asset, priceUsd);
    if (days.length) source = "gecko";

    if (!days.length) {
      try {
        days = await loadPaprikaOhlcv(asset, "24h", "-24h");
        if (!(days.length && seriesMatchesQuote(days, priceUsd))) days = [];
        else source = "paprika";
      } catch (_) {
        days = [];
      }
    }

    return { days, source };
  }

  function minClose(series) {
    let best = Infinity;
    for (let i = 0; i < (series?.length || 0); i++) {
      const c = Number(series[i].c);
      if (c > 0 && c < best) best = c;
    }
    return best < Infinity ? best : NaN;
  }

  function barFloor(p) {
    const l = Number(p?.l);
    if (l > 0) return l;
    const c = Number(p?.c);
    return c > 0 ? c : NaN;
  }

  function findMinIndex(series, valueFn) {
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
   * Prefer lowest daily CLOSE. If that close is today (PLS/ProveX/INC case),
   * fall back to the wick-ATL day so we still have a climb path — never blank,
   * never start mid/high (bar 0 is forced to 0% in updateChart).
   */
  function findBottomIndex(series) {
    if (!series?.length) return 0;
    const closeI = findMinIndex(series, (p) => Number(p.c));
    const last = Number(series[series.length - 1]?.c);
    const closeFloor = Number(series[closeI]?.c);
    const atCloseFloor =
      closeI >= series.length - 1 ||
      (last > 0 && closeFloor > 0 && last <= closeFloor * 1.01);
    if (!atCloseFloor) return closeI;
    return findMinIndex(series, barFloor);
  }

  function resolveBottomPrice(series, bottomIndex) {
    if (!series?.length) return NaN;
    const last = Number(series[series.length - 1]?.c);
    const closeFloor = minClose(series);
    const atCloseFloor = last > 0 && closeFloor > 0 && last <= closeFloor * 1.01;
    if (atCloseFloor) {
      const wick = barFloor(series[bottomIndex]);
      return wick > 0 ? wick : closeFloor;
    }
    return closeFloor;
  }

  /** Bottom day → now. First painted bar is 0%. */
  function chartBars(payload) {
    const days = payload.days || [];
    if (!days.length) return [];
    const i = findBottomIndex(days);
    return days.slice(Math.max(0, i));
  }

  function clearChartSeries() {
    stopReveal();
    lastRevealSig = "";
    lastPinBars = 0;
    try {
      candleSeries?.setData([]);
      areaSeries?.setData([]);
    } catch (_) {
      /* chart not ready */
    }
  }

  function clearUi(asset) {
    setAssetTheme(asset.theme);
    clearChartSeries();
    setText("brand-subtitle", asset.subtitle);
    setText("asset-price-label", asset.label);
    setText("top-price", "—");
    setText("performance-direction", asset.label);
    setText("bottom-performance", "—");
    setText("bottom-multiple", "—");
    setText("performance-context", `SINCE THE ${asset.label} ALL-TIME LOW`);
    setText("cycle-title", `${asset.label} CYCLE PROGRESS`);
    setText("pulse-label", `24H ${asset.label} PULSE`);
    setText("pulse-change", "—");
    setText("cycle-progress-percent", "—");
    setText("chart-title", `${asset.label} · LOADING`);
    setText("chart-kicker", "LOADING DAILY HISTORY");
    const proof = $("chart-proof");
    if (proof) proof.textContent = "Loading candles…";
    const fill = $("cycle-fill");
    const thumb = $("cycle-thumb");
    if (fill) fill.style.width = "0.8%";
    if (thumb) {
      thumb.textContent = "—";
      thumb.style.left = "2%";
    }
    ["performance-direction", "bottom-performance", "bottom-multiple", "pulse-change"].forEach((id) => {
      const el = $(id);
      el?.classList.remove("is-up", "is-down");
    });
    $("bottom-performance")?.closest(".card")?.classList.remove("is-up", "is-down");
    $("pulse-change")?.closest(".pulse")?.classList.remove("is-up", "is-down");
    const logo = $("brand-asset-logo");
    if (logo) logo.src = asset.logo;
  }

  /** $ bottom matches the left-edge floor (close, or wick when sitting on close ATL). */
  function resolveBottom(_asset, series) {
    if (!series?.length) return NaN;
    return resolveBottomPrice(series, findBottomIndex(series));
  }

  function addSeriesCompat(kind, opts) {
    const LW = window.LightweightCharts;
    if (kind === "candlestick") {
      if (typeof chart.addCandlestickSeries === "function") return chart.addCandlestickSeries(opts);
      if (typeof chart.addSeries === "function" && LW.CandlestickSeries) {
        return chart.addSeries(LW.CandlestickSeries, opts);
      }
    }
    if (kind === "area") {
      if (typeof chart.addAreaSeries === "function") return chart.addAreaSeries(opts);
      if (typeof chart.addSeries === "function" && LW.AreaSeries) {
        return chart.addSeries(LW.AreaSeries, opts);
      }
    }
    throw new Error("no " + kind + " series API");
  }

  function ensureChart() {
    const host = $("chart-host");
    if (!host) return null;
    if (chart) return chart;
    if (!window.LightweightCharts) {
      setStatus("Chart library failed to load", "error");
      return null;
    }

    chart = window.LightweightCharts.createChart(host, {
      layout: {
        background: { type: "solid", color: "transparent" },
        textColor: "rgba(255,238,241,0.72)",
        fontFamily: "Manrope, system-ui, sans-serif",
        fontSize: 12,
      },
      localization: {
        priceFormatter: fmtAxisPct,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { visible: false },
      },
      // % scale on the LEFT
      leftPriceScale: {
        visible: true,
        borderVisible: false,
        scaleMargins: { top: 0.1, bottom: 0.02 },
      },
      rightPriceScale: {
        visible: false,
        borderVisible: false,
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
        // First bar flush left / last flush right — wipe starts at the real left edge
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      crosshair: {
        mode: window.LightweightCharts.CrosshairMode?.Normal ?? 0,
        vertLine: { color: "rgba(255,255,255,0.25)", labelBackgroundColor: "#7a0018" },
        horzLine: { color: "rgba(255,255,255,0.25)", labelBackgroundColor: "#7a0018" },
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    });

    // Parked off-scale — must not share left % scale (precision:8 was poisoning ticks)
    candleSeries = addSeriesCompat("candlestick", {
      upColor: "#3dff9a",
      downColor: "#ff4d6d",
      borderUpColor: "#3dff9a",
      borderDownColor: "#ff4d6d",
      wickUpColor: "#3dff9a",
      wickDownColor: "#ff4d6d",
      priceScaleId: "unused",
      visible: false,
      priceFormat: PCT_PRICE_FORMAT,
    });

    areaSeries = addSeriesCompat("area", {
      lineColor: "#ff5d8e",
      topColor: "rgba(255, 93, 142, 0.35)",
      bottomColor: "rgba(255, 23, 79, 0.02)",
      lineWidth: 3,
      priceLineVisible: true,
      lastValueVisible: true,
      baseLineVisible: false,
      priceScaleId: "left",
      priceFormat: PCT_PRICE_FORMAT,
    });

    const ro = new ResizeObserver(() => {
      if (!chart || !host) return;
      chart.applyOptions({ width: host.clientWidth, height: host.clientHeight });
      if (lastPinBars > 0) pinSeriesToEdges(lastPinBars);
    });
    ro.observe(host);
    chart.applyOptions({ width: host.clientWidth, height: Math.max(260, host.clientHeight) });
    return chart;
  }

  /** Brand line + fill — locked to asset, never flips green/red with performance. */
  function brandChartColors(theme) {
    if (theme === "pls") {
      return {
        lineColor: "#2ec8ff",
        topColor: "rgba(46, 200, 255, 0.45)",
        bottomColor: "rgba(46, 200, 255, 0.02)",
        marker: "#9ef0ff",
        meta: "#3a0a7a",
      };
    }
    if (theme === "ehex") {
      return {
        lineColor: "#c77dff",
        topColor: "rgba(199, 125, 255, 0.45)",
        bottomColor: "rgba(122, 44, 255, 0.03)",
        marker: "#e0b3ff",
        meta: "#4a148c",
      };
    }
    if (theme === "provex") {
      return {
        lineColor: "#ff8c32",
        topColor: "rgba(255, 140, 50, 0.45)",
        bottomColor: "rgba(255, 100, 20, 0.03)",
        marker: "#ffd0a0",
        meta: "#6a2808",
      };
    }
    if (theme === "inc") {
      return {
        lineColor: "#3dff9a",
        topColor: "rgba(61, 255, 154, 0.45)",
        bottomColor: "rgba(20, 160, 90, 0.03)",
        marker: "#9effc8",
        meta: "#0a6a3a",
      };
    }
    if (theme === "plsx") {
      return {
        lineColor: "#00e5c0",
        topColor: "rgba(0, 229, 192, 0.45)",
        bottomColor: "rgba(0, 160, 130, 0.03)",
        marker: "#9fffed",
        meta: "#044840",
      };
    }
    if (theme === "pdai") {
      return {
        lineColor: "#ffe14a",
        topColor: "rgba(255, 225, 74, 0.5)",
        bottomColor: "rgba(139, 90, 20, 0.08)",
        marker: "#fff6a8",
        meta: "#6b3e14",
      };
    }
    if (theme === "pcock") {
      return {
        lineColor: "#e8eef8",
        topColor: "rgba(232, 238, 248, 0.4)",
        bottomColor: "rgba(200, 210, 230, 0.04)",
        marker: "#ffffff",
        meta: "#1e2430",
      };
    }
    if (theme === "meme") {
      return {
        lineColor: "#2fe0c0",
        topColor: "rgba(47, 224, 192, 0.42)",
        bottomColor: "rgba(47, 224, 192, 0.02)",
        marker: "#ffe566",
        meta: "#0a6a78",
      };
    }
    return {
      lineColor: "#ff00ff",
      topColor: "rgba(255, 0, 255, 0.42)",
      bottomColor: "rgba(255, 15, 111, 0.04)",
      marker: "#ff9aff",
      meta: "#111111",
    };
  }

  /** Page shell = asset brand (HEX red, eHEX purple, PLS cyan…). */
  function setAssetTheme(theme) {
    const t = theme || "hex";
    document.documentElement.dataset.theme = t;
    document.body.dataset.theme = t;
    document.body.classList.remove("tone-up", "tone-down");
    delete document.documentElement.dataset.tone;
    delete document.body.dataset.tone;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", brandChartColors(t).meta);
  }

  function updateChart(payload, up) {
    ensureChart();
    if (!candleSeries || !areaSeries) return;

    const { bottom, quote, asset } = payload;
    const bars = chartBars(payload);
    const srcTag =
      payload.candleSource === "paprika"
        ? "PAPRIKA"
        : payload.candleSource === "gecko"
          ? "GECKO"
          : "DEX";

    setAssetTheme(asset.theme);
    const c = brandChartColors(asset.theme);
    if (typeof areaSeries.setMarkers === "function") areaSeries.setMarkers([]);
    if (typeof candleSeries.setMarkers === "function") candleSeries.setMarkers([]);

    // HARD: bar 0 = 0% (the bottom). Later bars = % above that close. Never start mid/high.
    const pctBars =
      bottom > 0
        ? bars.map((p, i) => ({
            time: p.t,
            value: i === 0 ? 0 : ((p.c / bottom) - 1) * 100,
          }))
        : [];
    const maxPct = pctBars.length ? Math.max(...pctBars.map((p) => p.value)) : 0;
    if (bars.length < 2 || !(bottom > 0) || !pctBars.length) {
      stopReveal();
      lastRevealSig = "";
      candleSeries.setData([]);
      areaSeries.setData([]);
      setText("chart-title", `${asset.label} · WAITING ON CANDLES`);
      return;
    }

    const scaleMax = Math.max(1, maxPct);
    const sig = `${asset.label}|${bars[0].t}|${bars[bars.length - 1].t}|${bars.length}|${bottom}`;

    candleSeries.applyOptions({ visible: false });
    areaSeries.applyOptions({
      visible: true,
      lineColor: c.lineColor,
      topColor: c.topColor,
      bottomColor: c.bottomColor,
      crosshairMarkerBorderColor: c.marker,
      priceLineColor: c.lineColor,
      priceFormat: PCT_PRICE_FORMAT,
      lastValueVisible: false,
      priceLineVisible: false,
      baseLineVisible: false,
      autoscaleInfoProvider: () => ({
        priceRange: {
          minValue: 0,
          maxValue: scaleMax * 1.08,
        },
      }),
    });
    // Paint the full final chart first (scale + %), then wipe-reveal the line only
    areaSeries.setData(pctBars);
    pinSeriesToEdges(pctBars.length);
    requestAnimationFrame(() => pinSeriesToEdges(pctBars.length));

    if (sig !== lastRevealSig) {
      lastRevealSig = sig;
      revealLineLeftToRight(pctBars.length);
    } else if (revealActive) {
      // mid-wipe refresh — do not interrupt
    } else {
      pinSeriesToEdges(pctBars.length);
      areaSeries.applyOptions({ lastValueVisible: true, priceLineVisible: true });
    }

    setText("chart-kicker", `FROM THE LOW · DAILY % · ${srcTag}`);
    setText("chart-title", `${asset.label} · FROM THE LOW`);

    const last = bars[bars.length - 1];
    const when = last ? new Date(last.t * 1000).toISOString().replace("T", " ").slice(0, 16) + "Z" : "—";
    const proof = $("chart-proof");
    if (proof) {
      proof.innerHTML =
        `${bars.length} daily bars from the low · last ${fmtPrice(last?.c)} @ ${when} · ` +
        `Dex spot ${fmtPrice(quote.priceUsd)} · ` +
        `<a href="${quote.url || asset.dexUrl}" target="_blank" rel="noopener noreferrer">verify on DexScreener</a>`;
    }
  }

  function updateCycle(multiple) {
    const pctOfTarget = Math.min(100, (multiple / TARGET_MULTIPLE) * 100);
    setText(
      "cycle-progress-percent",
      pctOfTarget < 0.01 ? pctOfTarget.toFixed(3) + "%" : pctOfTarget.toFixed(2) + "%"
    );
    const fill = $("cycle-fill");
    const thumb = $("cycle-thumb");
    const meter = $("cycle-progress-meter");
    if (fill) fill.style.width = Math.max(0.8, pctOfTarget) + "%";
    if (thumb) {
      thumb.textContent = fmtMult(multiple);
      thumb.style.left = Math.max(2, Math.min(98, pctOfTarget)) + "%";
    }
    if (meter) meter.setAttribute("aria-valuenow", String(pctOfTarget));
  }

  function markTabs(assetKey) {
    document.querySelectorAll('[role="tab"]').forEach((btn) => {
      const on = btn.getAttribute("data-asset") === assetKey;
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function normalizeAssetKey(raw) {
    if (!raw) return null;
    const s = String(raw).trim().replace(/^#/, "");
    if (ASSETS[s]) return s;
    const lower = s.toLowerCase();
    for (const k of Object.keys(ASSETS)) {
      if (k.toLowerCase() === lower) return k;
      if (ASSETS[k].symbol.toLowerCase() === lower) return k;
      if (ASSETS[k].label.toLowerCase() === lower) return k;
    }
    return null;
  }

  /** Stay on the same asset across browser refresh — hash only, no navigation. */
  function readAssetFromUrl() {
    const hash = (location.hash || "").replace(/^#/, "").split(/[?&]/)[0];
    const fromHash = normalizeAssetKey(hash);
    if (fromHash) return fromHash;
    try {
      return normalizeAssetKey(new URLSearchParams(location.search).get("asset"));
    } catch (_) {
      return null;
    }
  }

  function writeAssetToUrl(assetKey) {
    if (!ASSETS[assetKey]) return;
    const next = location.pathname + "#" + assetKey;
    if (location.pathname + location.hash === next && !location.search) return;
    history.replaceState(null, "", next);
  }

  function apply(assetKey, payload) {
    const asset = ASSETS[assetKey];
    const { quote, days } = payload;
    if (!quote || !Number.isFinite(quote.priceUsd) || quote.priceUsd <= 0) return;
    const series = chartBars(payload);
    const bottom = resolveBottom(asset, days);
    if (!Number.isFinite(bottom) || bottom <= 0) return;
    payload = { ...payload, bottom };
    const price = quote.priceUsd;
    const multiple = price / bottom;
    const perfPct = (multiple - 1) * 100;
    const up = perfPct >= 0;

    setText("brand-subtitle", asset.subtitle);
    setText("asset-price-label", asset.label);
    setText("top-price", fmtPrice(price));
    setText("performance-direction", up ? asset.upCopy : asset.downCopy);
    setText("bottom-performance", fmtPct(perfPct));
    setText("bottom-multiple", fmtMult(multiple));
    setText("performance-context", `SINCE THE ${asset.label} ALL-TIME LOW`);
    setText("cycle-kicker", asset.cycleKicker || "THE 10,000X CLIMB");
    setText("cycle-title", `${asset.label} CYCLE PROGRESS`);
    setText("pulse-label", `24H ${asset.label} PULSE`);
    setText("pulse-change", fmtPct(quote.change24h));

    setAssetTheme(asset.theme);
    $("bottom-performance")?.closest(".card")?.classList.add("is-brand");
    $("bottom-performance")?.closest(".card")?.classList.remove("is-up", "is-down");
    $("pulse-change")?.closest(".pulse")?.classList.add("is-brand");
    $("pulse-change")?.closest(".pulse")?.classList.remove("is-up", "is-down");

    const logo = $("brand-asset-logo");
    if (logo) logo.src = asset.logo;

    updateChart({ ...payload, asset, series }, up);
    updateCycle(multiple);

    const srcLabel =
      payload.candleSource === "paprika"
        ? "DexPaprika"
        : payload.candleSource === "gecko"
          ? "Gecko backup"
          : "Dex path";
    setStatus(
      `<strong>LIVE</strong> · DexScreener · ${srcLabel} · bottom ${fmtPrice(bottom)} · ` +
        `<a href="${quote.url || asset.dexUrl}" target="_blank" rel="noopener noreferrer">pair</a>`,
      "ok"
    );
    document.title = `${asset.label} From The Bottom · ${SITE}`;

    if ($("share-dialog")?.open) renderShareCard(assetKey, shareMode);
    syncShareModeButtons();
  }

  function paintFromDex(assetKey, quote) {
    const asset = ASSETS[assetKey];
    if (!asset || !quote) return;
    const prev = cache.get(assetKey);
    const hasRealDays = !!(isRealCandleSource(prev?.candleSource) && isDenseDays(prev.days));
    if (!hasRealDays) {
      cache.set(assetKey, {
        quote,
        days: prev?.days || [],
        bottom: prev?.bottom,
        at: Date.now(),
        candleSource: prev?.candleSource || "",
        candlesAt: prev?.candlesAt || 0,
      });
      // Only blank while truly empty — never wipe a chart that already painted
      if (current === assetKey && !isDenseDays(prev?.days)) {
        setText("chart-title", `${asset.label} · LOADING`);
        setText("chart-kicker", "LOADING DAILY HISTORY");
      }
      return;
    }
    const days = prev.days;
    const bottom = resolveBottom(asset, days);
    const payload = {
      quote,
      days,
      bottom,
      at: Date.now(),
      candleSource: prev.candleSource,
      candlesAt: prev.candlesAt || 0,
    };
    cache.set(assetKey, payload);
    if (current === assetKey) apply(assetKey, payload);
  }

  async function enrichCandles(assetKey, quote) {
    const asset = ASSETS[assetKey];
    if (!asset || !quote) return;
    const key = assetKey + ":ohlcv";
    if (candleInflight.has(key)) return;
    const prev = cache.get(assetKey);
    if (
      isRealCandleSource(prev?.candleSource) &&
      prev.candlesAt &&
      Date.now() - prev.candlesAt < CANDLE_TTL_MS &&
      isDenseDays(prev.days)
    ) {
      if (current === assetKey) apply(assetKey, { ...prev, quote });
      return;
    }

    candleInflight.add(key);
    try {
      const got = await withGeckoLock(() => loadCandlesForMode(asset, quote.priceUsd));
      if (!got.days.length) {
        // Keep whatever already drew (cache / prior page). Gecko 429 must not kill the chart.
        if (current === assetKey && !isDenseDays(prev?.days)) {
          setStatus(`Waiting on daily candles for ${asset.label}…`, "loading");
          setText("chart-title", `${asset.label} · WAITING ON CANDLES`);
        }
        return;
      }

      const days =
        got.days.length >= (prev?.days?.length || 0)
          ? got.days
          : isDenseDays(prev?.days)
            ? prev.days
            : got.days;
      const bottom = resolveBottom(asset, days);
      const payload = {
        quote,
        days,
        bottom,
        at: Date.now(),
        candlesAt: Date.now(),
        candleSource: got.source || "gecko",
      };
      // Always keep the bag even if the user already switched tabs
      cache.set(assetKey, payload);
      saveStoredCandles(assetKey, payload);
      if (current === assetKey) apply(assetKey, payload);
    } finally {
      candleInflight.delete(key);
    }
  }

  async function refresh(assetKey = current) {
    const asset = ASSETS[assetKey];
    if (!asset) return;
    const gen = ++loadGen;
    const switching = current !== assetKey;

    current = assetKey;
    markTabs(assetKey);
    writeAssetToUrl(assetKey);
    // Only wipe when changing assets — periodic refresh must not flash-kill the line
    if (switching) clearChartSeries();
    let cached = cache.get(assetKey);
    if (!cached) {
      const stored = loadStoredCandles(assetKey);
      if (stored) {
        cached = {
          quote: {
            priceUsd: stored.days?.[stored.days.length - 1]?.c || 0,
            change24h: NaN,
            url: asset.dexUrl,
            source: "cache",
          },
          days: stored.days || [],
          bottom: stored.bottom,
          at: stored.candlesAt || Date.now(),
          candlesAt: stored.candlesAt || 0,
          candleSource: stored.candleSource,
        };
        cache.set(assetKey, cached);
      }
    }
    if (cached && (cached.quote?.priceUsd > 0 || (cached.days?.length || 0) >= 14)) {
      apply(assetKey, cached);
    } else {
      clearUi(asset);
      setStatus(`Loading ${asset.label}…`, "loading");
    }

    try {
      const quote = await loadQuote(asset);
      if (gen !== loadGen || current !== assetKey) return;
      if (!Number.isFinite(quote.priceUsd) || quote.priceUsd <= 0) {
        throw new Error("bad price");
      }
      if (current === assetKey) {
        paintFromDex(assetKey, quote);
        enrichCandles(assetKey, quote);
      }
    } catch (err) {
      console.error("[live] dex", assetKey, err);
      if (gen !== loadGen || current !== assetKey) return;
      const hit = cache.get(assetKey);
      if (hit?.quote?.priceUsd > 0 || hit?.days?.length) {
        apply(assetKey, hit);
        setStatus(`Showing last good ${asset.label} · Dex delayed`, "loading");
      } else {
        clearUi(asset);
        setStatus(`DexScreener error for ${asset.label}: ${err.message || err}`, "error");
      }
    }
  }

  function loadImage(src) {
    if (imgCache.has(src)) return Promise.resolve(imgCache.get(src));
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        imgCache.set(src, img);
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  function themeColors(theme) {
    if (theme === "pls") {
      return {
        g0: "#14022e",
        g1: "#6b1aff",
        g2: "#2ec8ff",
        accent: "#9ef0ff",
        up: "#2ec8ff",
        down: "#2ec8ff",
        glass: "rgba(30, 10, 80, 0.5)",
      };
    }
    if (theme === "ehex") {
      return {
        g0: "#1a0533",
        g1: "#4a148c",
        g2: "#7b2cff",
        accent: "#e0b3ff",
        up: "#c77dff",
        down: "#c77dff",
        glass: "rgba(40, 10, 80, 0.5)",
      };
    }
    if (theme === "provex") {
      return {
        g0: "#1a0800",
        g1: "#c45a10",
        g2: "#ff8c32",
        accent: "#ffd0a0",
        up: "#ff8c32",
        down: "#ff8c32",
        glass: "rgba(40, 16, 4, 0.5)",
      };
    }
    if (theme === "inc") {
      return {
        g0: "#031a0c",
        g1: "#0a8a4a",
        g2: "#3dff9a",
        accent: "#9effc8",
        up: "#3dff9a",
        down: "#3dff9a",
        glass: "rgba(4, 40, 20, 0.5)",
      };
    }
    if (theme === "plsx") {
      return {
        g0: "#021412",
        g1: "#0a8a78",
        g2: "#00e5c0",
        accent: "#9fffed",
        up: "#00e5c0",
        down: "#00e5c0",
        glass: "rgba(4, 28, 26, 0.55)",
      };
    }
    if (theme === "pdai") {
      return {
        g0: "#2a1608",
        g1: "#6b3e14",
        g2: "#ffe14a",
        accent: "#fff6a8",
        up: "#ffe14a",
        down: "#ffe14a",
        glass: "rgba(42, 24, 10, 0.55)",
      };
    }
    if (theme === "pcock") {
      return {
        g0: "#0a0c12",
        g1: "#4a5568",
        g2: "#e8eef8",
        accent: "#ffffff",
        up: "#e8eef8",
        down: "#e8eef8",
        glass: "rgba(20, 24, 32, 0.55)",
      };
    }
    if (theme === "meme") {
      return {
        g0: "#031820",
        g1: "#0a6a78",
        g2: "#2fe0c0",
        accent: "#ffe566",
        up: "#2fe0c0",
        down: "#2fe0c0",
        glass: "rgba(4, 28, 40, 0.5)",
      };
    }
    return {
      g0: "#111111",
      g1: "#ff0f6f",
      g2: "#ff00ff",
      accent: "#ffdb01",
      up: "#ff00ff",
      down: "#ff00ff",
      glass: "rgba(17, 17, 17, 0.55)",
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function hexToRgba(hex, a) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${a})`;
  }

  function drawAreaSpark(ctx, pts, x, y, w, h, color) {
    if (!pts.length) return;
    const n = pts.length;
    const xs = pts.map((_, i) => x + (i / Math.max(n - 1, 1)) * w);
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = Math.max(max - min, 1e-12);
    const pad = h * 0.08;
    const ys = pts.map((v) => y + pad + (h - pad * 2) * (1 - (v - min) / span));

    ctx.save();
    const fill = ctx.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, hexToRgba(color, 0.55));
    fill.addColorStop(1, hexToRgba(color, 0));
    ctx.beginPath();
    ctx.moveTo(xs[0], y + h);
    xs.forEach((px, i) => ctx.lineTo(px, ys[i]));
    ctx.lineTo(xs[n - 1], y + h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    xs.forEach((px, i) => (i ? ctx.lineTo(px, ys[i]) : ctx.moveTo(px, ys[i])));
    ctx.stroke();
    ctx.shadowBlur = 0;

    const lx = xs[n - 1];
    const ly = ys[n - 1];
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(lx, ly, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lx, ly, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawMiniCandles(ctx, bars, x, y, w, h, upColor, downColor) {
    if (!bars.length) return;
    const n = bars.length;
    const gap = 1.5;
    const cw = Math.max(2, (w - gap * (n - 1)) / n);
    let lo = Infinity;
    let hi = -Infinity;
    bars.forEach((b) => {
      lo = Math.min(lo, b.l ?? b.c);
      hi = Math.max(hi, b.h ?? b.c);
    });
    const span = Math.max(hi - lo, 1e-12);
    const yOf = (v) => y + h * (1 - (v - lo) / span);

    bars.forEach((b, i) => {
      const cx = x + i * (cw + gap) + cw / 2;
      const o = b.o ?? b.c;
      const c = b.c;
      const up = c >= o;
      const color = up ? upColor : downColor;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, yOf(b.h ?? c));
      ctx.lineTo(cx, yOf(b.l ?? c));
      ctx.stroke();
      const top = yOf(Math.max(o, c));
      const bot = yOf(Math.min(o, c));
      const bh = Math.max(2, bot - top);
      ctx.fillRect(cx - cw / 2, top, cw, bh);
    });
  }

  async function renderShareCard(assetKey = current, mode = shareMode) {
    const canvas = $("share-canvas");
    const payload = cache.get(assetKey);
    const asset = ASSETS[assetKey];
    if (!canvas || !payload || !asset) return;

    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const c = themeColors(asset.theme);
    const quote = payload.quote;
    const multiple = quote.priceUsd / payload.bottom;
    const perfPct = (multiple - 1) * 100;
    const today = quote.change24h;
    const value = mode === "bottom" ? perfPct : today;
    const up = Number.isFinite(value) ? value >= 0 : true;
    const tone = up ? c.up : c.down;

    // Background
    const grad = ctx.createLinearGradient(0, 0, W * 0.2, H);
    grad.addColorStop(0, c.g2);
    grad.addColorStop(0.4, c.g1);
    grad.addColorStop(1, c.g0);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Soft vignette + diagonal sheen
    const vig = ctx.createRadialGradient(W * 0.35, H * 0.25, 40, W * 0.5, H * 0.5, W * 0.75);
    vig.addColorStop(0, "rgba(255,255,255,0.08)");
    vig.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    for (let i = -6; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 100, 0);
      ctx.lineTo(i * 100 + 380, H);
      ctx.stroke();
    }
    ctx.restore();

    let logo = null;
    try {
      logo = await loadImage(asset.logo);
    } catch (_) {
      logo = null;
    }
    if (logo) {
      ctx.save();
      ctx.globalAlpha = 0.1;
      ctx.drawImage(logo, W - 300, H - 280, 320, 320);
      ctx.restore();
    }

    // Glass header bar
    ctx.fillStyle = c.glass;
    roundRect(ctx, 36, 28, W - 72, 96, 28);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.5;
    roundRect(ctx, 36, 28, W - 72, 96, 28);
    ctx.stroke();

    if (logo) ctx.drawImage(logo, 56, 44, 64, 64);

    ctx.fillStyle = "#fff";
    ctx.font = "800 36px Sora, Manrope, sans-serif";
    ctx.fillText(asset.label, 140, 72);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "700 15px Manrope, sans-serif";
    ctx.fillText(asset.tagline + "  ·  " + SITE, 140, 100);

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "800 18px Manrope, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(fmtPrice(quote.priceUsd), W - 56, 72);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "700 13px Manrope, sans-serif";
    ctx.fillText("LIVE USD", W - 56, 98);
    ctx.textAlign = "left";

    let title;
    if (mode === "bottom") title = up ? asset.shareTitleUp : asset.shareTitleDown;
    else if (mode === "today") title = up ? `${asset.label} IS UP` : `${asset.label} IS DOWN`;
    else title = up ? asset.shareTitleUp : asset.shareTitleDown;

    ctx.fillStyle = "#fff";
    ctx.font = "800 48px Sora, Manrope, sans-serif";
    ctx.fillText(title, 48, 190);

    ctx.fillStyle = tone;
    ctx.font = "800 128px Sora, Manrope, sans-serif";
    ctx.shadowColor = tone;
    ctx.shadowBlur = 28;
    ctx.fillText(fmtPct(value), 48, 318);
    ctx.shadowBlur = 0;

    const arrow = up ? "▲" : "▼";
    const pillText =
      mode === "today"
        ? `${arrow}  24H MOVE`
        : `${arrow}  ${fmtMult(multiple)} FROM BOTTOM`;
    ctx.font = "800 20px Manrope, sans-serif";
    const pw = ctx.measureText(pillText).width + 48;
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    roundRect(ctx, 48, 346, pw, 42, 21);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(pillText, 68, 374);

    // Chart panel
    const panelX = 48;
    const panelY = 410;
    const panelW = W - 96;
    const panelH = 168;
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    roundRect(ctx, panelX, panelY, panelW, panelH, 24);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.5;
    roundRect(ctx, panelX, panelY, panelW, panelH, 24);
    ctx.stroke();

    const dayBars = payload.days || [];
    const recent = dayBars.slice(-60);
    if (mode === "today" && recent.length > 4) {
      drawMiniCandles(ctx, recent.slice(-14), panelX + 24, panelY + 18, panelW - 48, panelH - 36, c.up, c.down);
    } else {
      const sparkSrc = (recent.length ? recent : dayBars).map((p) => p.c);
      drawAreaSpark(ctx, sparkSrc, panelX + 24, panelY + 18, panelW - 48, panelH - 36, tone);
    }

    // Footer brand
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    roundRect(ctx, 48, H - 72, 520, 40, 20);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "700 12px Manrope, sans-serif";
    ctx.fillText("SHARED VIA", 72, H - 46);
    ctx.fillStyle = "#fff";
    ctx.font = "800 16px Manrope, sans-serif";
    ctx.fillText(SITE.toUpperCase(), 168, H - 46);

    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "700 12px Manrope, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("DexScreener + GeckoTerminal · no tracking", W - 56, H - 46);
    ctx.textAlign = "left";
  }

  function syncShareModeButtons() {
    $("share-today")?.setAttribute("aria-pressed", shareMode === "today" ? "true" : "false");
    $("share-bottom")?.setAttribute("aria-pressed", shareMode === "bottom" ? "true" : "false");
  }

  async function openShare(mode = "today") {
    shareMode = mode;
    const dialog = $("share-dialog");
    const canvas = $("share-canvas");
    if (!dialog) return;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#1a0010";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#fff";
      ctx.font = "700 36px Manrope, sans-serif";
      ctx.fillText("Rendering…", 56, 120);
    }
    syncShareModeButtons();
    dialog.showModal();
    if (!cache.get(current)) await refresh(current);
    if (!cache.get(current)) {
      if (canvas) {
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#1a0010";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#ff6b8a";
        ctx.font = "700 32px Manrope, sans-serif";
        ctx.fillText("No live data yet — try again", 56, 120);
      }
      return;
    }
    await renderShareCard(current, mode);
  }

  function downloadShare() {
    const canvas = $("share-canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `ihelpmaybe-${current}-${shareMode}.png`;
    a.click();
  }

  async function copyShare() {
    const canvas = $("share-canvas");
    if (!canvas || !navigator.clipboard || !window.ClipboardItem) {
      downloadShare();
      return;
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setStatus("Share card copied · nothing uploaded", "ok");
  }

  function wire() {
    document.querySelectorAll('[role="tab"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-asset");
        if (key) refresh(key);
      });
    });
    window.addEventListener("hashchange", () => {
      const key = readAssetFromUrl();
      if (key && key !== current) refresh(key);
    });
    $("quick-share")?.addEventListener("click", () => openShare("today"));
    $("share-today")?.addEventListener("click", () => {
      shareMode = "today";
      syncShareModeButtons();
      renderShareCard(current, shareMode);
    });
    $("share-bottom")?.addEventListener("click", () => {
      shareMode = "bottom";
      syncShareModeButtons();
      renderShareCard(current, shareMode);
    });
    $("share-download")?.addEventListener("click", downloadShare);
    $("share-copy")?.addEventListener("click", () => {
      copyShare().catch(() => downloadShare());
    });
    $("close-share")?.addEventListener("click", () => $("share-dialog")?.close());
    $("share-dialog")?.addEventListener("click", (e) => {
      if (e.target === $("share-dialog")) $("share-dialog").close();
    });
  }

  function boot() {
    // Wait for deferred Lightweight Charts if needed
    let tries = 0;
    const start = () => {
      if (!window.LightweightCharts && tries++ < 40) {
        window.setTimeout(start, 50);
        return;
      }
      ensureChart();
      wire();
      refresh(readAssetFromUrl() || "HEX");
      timer = window.setInterval(() => refresh(current), REFRESH_MS);
    };
    start();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.TBCLive = { refresh, ASSETS, openShare, renderShareCard };
})();
