/**
 * Live engine for thebestchart archival shell.
 * Prices: DexScreener. History: GeckoTerminal pool OHLCV.
 * Chart + from-bottom stats write into the existing DOM ids.
 */
(() => {
  "use strict";

  const TARGET_MULTIPLE = 10000;
  const OHLCV_LIMIT = 120;
  const REFRESH_MS = 60_000;

  /** @type {Record<string, {symbol:string, label:string, subtitle:string, token:string, pool:string, chain:string, measuredBottom?:number, upCopy:string, downCopy:string, dexUrl:string}>} */
  const ASSETS = {
    HEX: {
      symbol: "HEX",
      label: "HEX",
      subtitle: "HEX THE BETTER BITCOIN",
      token: "0x2b591e99afe9f32eaa6214f7b7629768c40eeb39",
      pool: "0xf1f4ee610b2babb05c635f726ef8b0c568c8dc65",
      chain: "pulsechain",
      // Implied from archive.is Jul-31 capture ($0.00228 / 3.32x)
      measuredBottom: 0.00068675,
      upCopy: "HEX IS UP",
      downCopy: "HEX IS DOWN",
      dexUrl: "https://dexscreener.com/pulsechain/0xf1f4ee610b2babb05c635f726ef8b0c568c8dc65",
    },
    PLS: {
      symbol: "PLS",
      label: "PLS",
      subtitle: "PULSECHAIN",
      token: "0xa1077a294dde1b09bb078844df40758a5d0f9a27",
      pool: "0xe56043671df55de5cdf8459710433c10324de0ae",
      chain: "pulsechain",
      upCopy: "PLS IS PULSING",
      downCopy: "PLS IS COOLING",
      dexUrl: "https://dexscreener.com/pulsechain/0xe56043671df55de5cdf8459710433c10324de0ae",
    },
    PLSX: {
      symbol: "PLSX",
      label: "PLSX",
      subtitle: "PULSEX",
      token: "0x95b303987a60c71504d99aa1b13b4da07b0790ab",
      pool: "0x1b45b9148791d3a104184cd5dfe5ce57193a3ee9",
      chain: "pulsechain",
      upCopy: "PLSX IS UP",
      downCopy: "PLSX IS DOWN",
      dexUrl: "https://dexscreener.com/pulsechain/0x1b45b9148791d3a104184cd5dfe5ce57193a3ee9",
    },
    INC: {
      symbol: "INC",
      label: "INC",
      subtitle: "INCENTIVE",
      token: "0x2fa878ab3f87cc1c9737fc071108f904c0b0c95d",
      pool: "0xf808bb6265e9ca27002c0a04562bf50d4fe37eaa",
      chain: "pulsechain",
      upCopy: "INC IS UP",
      downCopy: "INC IS DOWN",
      dexUrl: "https://dexscreener.com/pulsechain/0xf808bb6265e9ca27002c0a04562bf50d4fe37eaa",
    },
    pDAI: {
      symbol: "pDAI",
      label: "pDAI",
      subtitle: "MEME · PDAI",
      token: "0x75c84ca7ec3f14e4f53acabf6edd628cd1b22bc1",
      pool: "0x25687d10560849173d3bcce0f67ec930517f35d4",
      chain: "pulsechain",
      upCopy: "pDAI IS UP",
      downCopy: "pDAI IS DOWN",
      dexUrl: "https://dexscreener.com/pulsechain/0x25687d10560849173d3bcce0f67ec930517f35d4",
    },
    pCOCK: {
      symbol: "pCOCK",
      label: "pCOCK",
      subtitle: "MEME · PCOCK",
      token: "0xc10a4ed9b4042222d69ff0b374eddd47ed90fc1f",
      pool: "0xe8b0d62468802924662a21c8c666a2fec97affe6",
      chain: "pulsechain",
      upCopy: "pCOCK 24H",
      downCopy: "pCOCK 24H",
      dexUrl: "https://dexscreener.com/pulsechain/0xe8b0d62468802924662a21c8c666a2fec97affe6",
    },
  };

  const ORDER = ["HEX", "PLS", "PLSX", "INC", "pDAI", "pCOCK"];

  /** Chart plot box inside #hex-chart viewBox 0 0 998 320 */
  const PLOT = { x0: 92, x1: 966, y0: 36, y1: 259 };

  let current = "HEX";
  let timer = 0;
  const cache = new Map();

  const $ = (id) => document.getElementById(id);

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

  function fmtMult(n) {
    if (!Number.isFinite(n) || n <= 0) return "—";
    if (n >= 100) return n.toFixed(0) + "x";
    if (n >= 10) return n.toFixed(1) + "x";
    return n.toFixed(2) + "x";
  }

  function fmtDay(tsSec) {
    return new Date(tsSec * 1000).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
    });
  }

  async function fetchJson(url) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(res.status + " " + url);
    return res.json();
  }

  async function loadQuote(asset) {
    const data = await fetchJson(
      `https://api.dexscreener.com/latest/dex/pairs/${asset.chain}/${asset.pool}`
    );
    const pair = data.pair || (data.pairs && data.pairs[0]);
    if (!pair) throw new Error("no pair for " + asset.symbol);
    return {
      priceUsd: Number(pair.priceUsd),
      change24h: Number(pair.priceChange?.h24),
      url: pair.url || asset.dexUrl,
    };
  }

  async function loadHistory(asset) {
    const url =
      `https://api.geckoterminal.com/api/v2/networks/${asset.chain}/pools/` +
      `${asset.pool}/ohlcv/day?aggregate=1&limit=${OHLCV_LIMIT}`;
    const data = await fetchJson(url);
    const list = data?.data?.attributes?.ohlcv_list;
    if (!Array.isArray(list) || !list.length) throw new Error("no ohlcv for " + asset.symbol);
    // Gecko returns newest-first: [ts, open, high, low, close, volume]
    return list
      .map((row) => ({ t: row[0], c: Number(row[4]), l: Number(row[3]) }))
      .filter((p) => Number.isFinite(p.c) && p.c > 0)
      .reverse();
  }

  function resolveBottom(asset, series) {
    const seriesLow = Math.min(...series.map((p) => Math.min(p.c, p.l || p.c)));
    if (Number.isFinite(asset.measuredBottom) && asset.measuredBottom > 0) {
      // Fixed cycle bottom (HEX from archive-implied low); chart may dip below 0% if price undercut it
      return asset.measuredBottom;
    }
    return seriesLow;
  }

  function buildPath(series, bottom) {
    const n = series.length;
    if (n < 2) return { line: "", area: "", maxPct: 0, pts: [] };

    const pcts = series.map((p) => ((p.c / bottom) - 1) * 100);
    const maxPct = Math.max(0, ...pcts);
    const span = Math.max(maxPct, 1);
    const { x0, x1, y0, y1 } = PLOT;
    const w = x1 - x0;
    const h = y1 - y0;

    const pts = pcts.map((pct, i) => {
      const x = x0 + (i / (n - 1)) * w;
      const y = y1 - (pct / span) * h;
      return { x, y, pct, t: series[i].t, price: series[i].c };
    });

    const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const area =
      `M${pts[0].x.toFixed(1)} ${y1.toFixed(1)} ` +
      pts.map((p) => `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") +
      ` L${pts[pts.length - 1].x.toFixed(1)} ${y1.toFixed(1)} Z`;

    return { line, area, maxPct: span, pts };
  }

  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  function updateYAxis(maxPct) {
    const svg = $("hex-chart");
    if (!svg) return;
    // Right-side % labels were static text nodes near the chart; update any
    // absolute labels that look like +N% next to the chart if present.
    const labels = ["+0%", ...[0.2, 0.4, 0.6, 0.8, 1].map((f) => fmtPct(maxPct * f, 0))];
    // Prefer dedicated ids if we stamped them; else leave static.
    labels.forEach((txt, i) => {
      const el = document.getElementById("yaxis-" + i);
      if (el) el.textContent = txt;
    });
  }

  function updateDates(series) {
    const host = $("chart-dates");
    if (!host || series.length < 2) return;
    const ticks = 6;
    const picks = [];
    for (let i = 0; i < ticks; i++) {
      const idx = Math.round((i / (ticks - 1)) * (series.length - 1));
      picks.push(fmtDay(series[idx].t));
    }
    const spans = host.querySelectorAll("span");
    if (spans.length) {
      picks.forEach((t, i) => {
        if (spans[i]) spans[i].textContent = t;
      });
    } else {
      host.textContent = picks.join(" · ");
    }
  }

  function ensureLiveLayers(svg) {
    let area = svg.querySelector("#live-area");
    if (!area) {
      area = document.createElementNS("http://www.w3.org/2000/svg", "path");
      area.id = "live-area";
      area.setAttribute("fill", "url(#chart-area)");
      area.setAttribute("stroke", "none");
      svg.appendChild(area);
    }
    let glow = svg.querySelector("#live-glow");
    if (!glow) {
      glow = document.createElementNS("http://www.w3.org/2000/svg", "path");
      glow.id = "live-glow";
      glow.setAttribute("fill", "none");
      glow.setAttribute("stroke", "#ff5d8e");
      glow.setAttribute("stroke-width", "6");
      glow.setAttribute("stroke-linecap", "round");
      glow.setAttribute("stroke-linejoin", "round");
      glow.setAttribute("opacity", "0.35");
      svg.appendChild(glow);
    }
    let line = svg.querySelector("#live-line");
    if (!line) {
      line = document.createElementNS("http://www.w3.org/2000/svg", "path");
      line.id = "live-line";
      line.setAttribute("fill", "none");
      line.setAttribute("stroke", "#ffffff");
      line.setAttribute("stroke-width", "2.6");
      line.setAttribute("stroke-linecap", "round");
      line.setAttribute("stroke-linejoin", "round");
      line.setAttribute("filter", "drop-shadow(0 0 6px rgba(255,93,142,.85))");
      svg.appendChild(line);
    }
    let dot = svg.querySelector("#live-endpoint");
    if (!dot) {
      dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.id = "live-endpoint";
      dot.setAttribute("r", "5.5");
      dot.setAttribute("fill", "#fff");
      dot.setAttribute("stroke", "#ff5d8e");
      dot.setAttribute("stroke-width", "2");
      svg.appendChild(dot);
    }
    return { area, glow, line, dot };
  }

  function updateChart(pathData) {
    const svg = $("hex-chart");
    if (!svg || !pathData.line) return;

    // Hide frozen archive strokes so live series is the only truth
    svg.querySelectorAll("path").forEach((p) => {
      if (p.id && p.id.startsWith("live-")) return;
      const fill = p.getAttribute("fill") || "";
      if (fill.includes("chart-area") || fill === "none" || p.hasAttribute("stroke")) {
        p.style.opacity = "0";
      }
    });

    const layers = ensureLiveLayers(svg);
    if (pathData.area) layers.area.setAttribute("d", pathData.area);
    layers.glow.setAttribute("d", pathData.line);
    layers.line.setAttribute("d", pathData.line);

    const last = pathData.pts[pathData.pts.length - 1];
    if (last) {
      layers.dot.setAttribute("cx", String(last.x));
      layers.dot.setAttribute("cy", String(last.y));
    }

    updateYAxis(pathData.maxPct);
  }

  function updateCycle(multiple) {
    const pctOfTarget = Math.min(100, (multiple / TARGET_MULTIPLE) * 100);
    setText("cycle-progress-percent", pctOfTarget < 0.01 ? pctOfTarget.toFixed(3) + "%" : pctOfTarget.toFixed(2) + "%");
    setText("cycle-current-multiple", fmtMult(multiple));

    const meter = $("cycle-progress-meter");
    if (meter) {
      meter.setAttribute("aria-valuenow", String(pctOfTarget));
      // Move thumb if present (first absolutely positioned child span often holds the chip)
      const thumb = meter.querySelector("[style*='left']") || meter.querySelector("span span");
      if (thumb && thumb.style) {
        const left = Math.max(0, Math.min(100, pctOfTarget));
        thumb.style.left = `calc(${left}% - 18px)`;
      }
    }

    // Progress fill bar if any width-styled child exists
    const fill = meter && meter.querySelector("[style*='width']");
    if (fill && fill.style && /width:\s*[\d.]+%/.test(fill.getAttribute("style") || "")) {
      fill.style.width = Math.max(0.5, pctOfTarget) + "%";
    }
  }

  function updateShareCopy(asset, quote, multiple, perfPct) {
    setText("share-asset-label", asset.label);
    setText("share-asset-mobile-label", asset.label);
    setText("share-bottom-label", fmtMult(multiple) + " FROM BOTTOM");
    setText("share-bottom-description", fmtPct(perfPct) + " since measured low");
    // Keep share dialog hidden until we rebuild canvas cards; numbers stay honest if opened.
  }

  function apply(assetKey, payload) {
    const asset = ASSETS[assetKey];
    const { quote, series, bottom } = payload;
    const price = quote.priceUsd;
    const multiple = price / bottom;
    const perfPct = (multiple - 1) * 100;
    const up = perfPct >= 0;

    setText("brand-subtitle", asset.subtitle);
    setText("asset-price-label", asset.label);
    setText("top-price", fmtPrice(price));
    setText("dex-asset-label", asset.label);
    setText("performance-direction", up ? asset.upCopy : asset.downCopy);
    setText("bottom-performance", fmtPct(perfPct));
    setText("bottom-multiple", fmtMult(multiple));
    setText("multiple-label", "BOTTOM MULTIPLE");
    setText("multiple-context", "FROM THE LOW");
    setText("performance-context", `SINCE THE MEASURED ${asset.label} BOTTOM`);
    setText("cycle-title", `${asset.label} CYCLE PROGRESS`);
    setText("chart-title", `${asset.label} · BOTTOM TO NOW`);
    setText("chart-kicker", "THE " + asset.label + " PERFORMANCE CHART");
    setText("pulse-label", `24H ${asset.label} PULSE`);
    setText("pulse-change", fmtPct(quote.change24h));

    const pathData = buildPath(series, bottom);
    updateChart(pathData);
    updateDates(series);
    updateCycle(multiple);
    updateShareCopy(asset, quote, multiple, perfPct);

    const dexLink = $("dex-price-link");
    const dexPreview = $("dex-preview-link");
    if (dexLink) dexLink.href = quote.url || asset.dexUrl;
    if (dexPreview) dexPreview.href = quote.url || asset.dexUrl;

    const note = document.querySelector(".tbc-archival-note");
    if (note) {
      note.innerHTML =
        `<strong>LIVE</strong> · DexScreener price · GeckoTerminal daily OHLCV · bottom ` +
        `${fmtPrice(bottom)} · <a href="${asset.dexUrl}" target="_blank" rel="noopener">pair</a>`;
    }

    document.title = `THEBESTCHART.COM · ${asset.label} From The Bottom`;
  }

  async function refresh(assetKey = current) {
    const asset = ASSETS[assetKey];
    if (!asset) return;
    current = assetKey;
    markTabs(assetKey);

    try {
      const [quote, series] = await Promise.all([loadQuote(asset), loadHistory(asset)]);
      const bottom = resolveBottom(asset, series);
      const payload = { quote, series, bottom };
      cache.set(assetKey, payload);
      apply(assetKey, payload);
    } catch (err) {
      console.error("[live]", assetKey, err);
      const note = document.querySelector(".tbc-archival-note");
      if (note) {
        note.textContent = "LIVE feed error for " + assetKey + " — retrying. " + String(err.message || err);
      }
      const cached = cache.get(assetKey);
      if (cached) apply(assetKey, cached);
    }
  }

  function markTabs(assetKey) {
    document.querySelectorAll('[role="tab"]').forEach((btn) => {
      const key = btn.getAttribute("data-asset") || (btn.textContent || "").trim();
      const on = key === assetKey;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.style.opacity = on ? "1" : "0.55";
    });
    const mobile = $("mobile-asset-select");
    if (mobile && mobile.value !== assetKey) mobile.value = assetKey;
  }

  function wireTabs() {
    document.querySelectorAll('[role="tab"]').forEach((btn) => {
      const label = (btn.textContent || "").trim();
      if (!ASSETS[label]) return;
      btn.setAttribute("data-asset", label);
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        refresh(label);
      });
    });

    const mobile = $("mobile-asset-select");
    if (mobile) {
      mobile.addEventListener("change", () => {
        const v = mobile.value;
        if (ASSETS[v]) refresh(v);
      });
    }
  }

  function boot() {
    // Drop theater banner tone
    const note = document.querySelector(".tbc-archival-note");
    if (note) note.textContent = "Connecting live feeds…";

    wireTabs();
    refresh("HEX");
    timer = window.setInterval(() => refresh(current), REFRESH_MS);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  // Expose for debugging
  window.TBCLive = { refresh, ASSETS, ORDER };
})();
