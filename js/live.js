/**
 * Live from-the-bottom chart — DexScreener + GeckoTerminal + Lightweight Charts.
 * No analytics. No wallets collected. Public market GETs only.
 */
(() => {
  "use strict";

  const TARGET_MULTIPLE = 10000;
  const OHLCV_DAY_LIMIT = 180;
  const OHLCV_HOUR_LIMIT = 168; // 7d hourly — denser, looks like a real chart
  const REFRESH_MS = 60_000;
  const SITE = "ihelpmaybe.github.io";
  /** @type {"usd"|"bottom"} */
  let chartMode = "usd";

  const ASSETS = {
    HEX: {
      symbol: "HEX",
      label: "HEX",
      subtitle: "HEX · FROM THE BOTTOM",
      token: "0x2b591e99afe9f32eaa6214f7b7629768c40eeb39",
      pool: "0xf1f4ee610b2babb05c635f726ef8b0c568c8dc65",
      chain: "pulsechain",
      measuredBottom: 0.00068675,
      upCopy: "HEX IS UP",
      downCopy: "HEX IS DOWN",
      shareTitleUp: "HEX IS UP",
      shareTitleDown: "HEX IS DOWN",
      tagline: "FROM THE BOTTOM",
      theme: "hex",
      logo: "assets/hex-3d-token-v5.webp",
      dexUrl: "https://dexscreener.com/pulsechain/0xf1f4ee610b2babb05c635f726ef8b0c568c8dc65",
    },
    PLS: {
      symbol: "PLS",
      label: "PLS",
      subtitle: "PULSECHAIN · FROM THE BOTTOM",
      token: "0xa1077a294dde1b09bb078844df40758a5d0f9a27",
      pool: "0xe56043671df55de5cdf8459710433c10324de0ae",
      chain: "pulsechain",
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
      theme: "pls",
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
      theme: "hex",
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
      shareTitleUp: "pDAI 24H",
      shareTitleDown: "pDAI 24H",
      tagline: "FROM THE BOTTOM",
      theme: "meme",
      logo: "assets/tbc-app-icon-512.png",
      dexUrl: "https://dexscreener.com/pulsechain/0x25687d10560849173d3bcce0f67ec930517f35d4",
    },
    pCOCK: {
      symbol: "pCOCK",
      label: "pCOCK",
      subtitle: "MEME · FROM THE BOTTOM",
      token: "0xc10a4ed9b4042222d69ff0b374eddd47ed90fc1f",
      pool: "0xe8b0d62468802924662a21c8c666a2fec97affe6",
      chain: "pulsechain",
      upCopy: "pCOCK 24H",
      downCopy: "pCOCK 24H",
      shareTitleUp: "pCOCK 24H",
      shareTitleDown: "pCOCK 24H",
      tagline: "FROM THE BOTTOM",
      theme: "meme",
      logo: "assets/tbc-app-icon-512.png",
      dexUrl: "https://dexscreener.com/pulsechain/0xe8b0d62468802924662a21c8c666a2fec97affe6",
    },
  };

  let current = "HEX";
  let timer = 0;
  let shareMode = "today";
  /** @type {Map<string, any>} */
  const cache = new Map();
  /** @type {Map<string, HTMLImageElement>} */
  const imgCache = new Map();

  let chart = null;
  let candleSeries = null;
  let areaSeries = null;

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

  async function fetchJson(url) {
    const res = await fetch(url, {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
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

  async function loadOhlcv(asset, timeframe, limit) {
    const url =
      `https://api.geckoterminal.com/api/v2/networks/${asset.chain}/pools/` +
      `${asset.pool}/ohlcv/${timeframe}?aggregate=1&limit=${limit}`;
    const data = await fetchJson(url);
    const list = data?.data?.attributes?.ohlcv_list;
    if (!Array.isArray(list) || !list.length) {
      throw new Error("no ohlcv for " + asset.symbol + " " + timeframe);
    }
    return mapOhlcv(list);
  }

  function resolveBottom(asset, series) {
    const seriesLow = Math.min(...series.map((p) => Math.min(p.c, p.l || p.c)));
    if (Number.isFinite(asset.measuredBottom) && asset.measuredBottom > 0) {
      return asset.measuredBottom;
    }
    return seriesLow;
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
      grid: {
        vertLines: { color: "rgba(255,255,255,0.06)" },
        horzLines: { color: "rgba(255,255,255,0.08)" },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.08, bottom: 0.08 },
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
      },
      crosshair: {
        mode: window.LightweightCharts.CrosshairMode?.Normal ?? 0,
        vertLine: { color: "rgba(255,255,255,0.25)", labelBackgroundColor: "#7a0018" },
        horzLine: { color: "rgba(255,255,255,0.25)", labelBackgroundColor: "#7a0018" },
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    });

    candleSeries = addSeriesCompat("candlestick", {
      upColor: "#3dff9a",
      downColor: "#ff4d6d",
      borderUpColor: "#3dff9a",
      borderDownColor: "#ff4d6d",
      wickUpColor: "#3dff9a",
      wickDownColor: "#ff4d6d",
      priceFormat: { type: "price", precision: 8, minMove: 0.00000001 },
    });

    areaSeries = addSeriesCompat("area", {
      lineColor: "#3dff9a",
      topColor: "rgba(61, 255, 154, 0.35)",
      bottomColor: "rgba(61, 255, 154, 0.02)",
      lineWidth: 2,
      priceLineVisible: true,
      lastValueVisible: true,
      priceFormat: {
        type: "custom",
        formatter: (v) => fmtPct(v, 1),
        minMove: 0.01,
      },
    });
    areaSeries.applyOptions({ visible: false });

    const ro = new ResizeObserver(() => {
      if (!chart || !host) return;
      chart.applyOptions({ width: host.clientWidth, height: host.clientHeight });
    });
    ro.observe(host);
    chart.applyOptions({ width: host.clientWidth, height: Math.max(260, host.clientHeight) });
    return chart;
  }

  function setTone(el, up) {
    if (!el) return;
    el.classList.toggle("is-up", up);
    el.classList.toggle("is-down", !up);
  }

  function chartColors(up) {
    if (up) {
      return {
        lineColor: "#3dff9a",
        topColor: "rgba(61, 255, 154, 0.42)",
        bottomColor: "rgba(61, 255, 154, 0.02)",
        marker: "#3dff9a",
      };
    }
    return {
      lineColor: "#ff6b8a",
      topColor: "rgba(255, 93, 142, 0.42)",
      bottomColor: "rgba(255, 23, 79, 0.02)",
      marker: "#ff5d8e",
    };
  }

  function syncModeButtons() {
    $("mode-usd")?.setAttribute("aria-pressed", chartMode === "usd" ? "true" : "false");
    $("mode-bottom")?.setAttribute("aria-pressed", chartMode === "bottom" ? "true" : "false");
  }

  function updateChart(payload, up) {
    ensureChart();
    if (!candleSeries || !areaSeries) return;

    const { hours, days, bottom, quote, asset } = payload;
    const hourSeries = hours?.length ? hours : days;
    const daySeries = days?.length ? days : hours;

    if (chartMode === "usd") {
      candleSeries.applyOptions({ visible: true });
      areaSeries.applyOptions({ visible: false });
      candleSeries.setData(
        hourSeries.map((p) => ({
          time: p.t,
          open: p.o ?? p.c,
          high: p.h ?? p.c,
          low: p.l ?? p.c,
          close: p.c,
        }))
      );
      setText("chart-kicker", "LIVE USD · HOURLY · GECKOTERMINAL");
      setText("chart-title", `${asset.label} · USD PRICE`);
    } else {
      candleSeries.applyOptions({ visible: false });
      areaSeries.applyOptions({ visible: true });
      const c = chartColors(up);
      areaSeries.applyOptions({
        lineColor: c.lineColor,
        topColor: c.topColor,
        bottomColor: c.bottomColor,
        crosshairMarkerBorderColor: c.marker,
        priceLineColor: c.lineColor,
      });
      areaSeries.setData(
        daySeries.map((p) => ({
          time: p.t,
          value: ((p.c / bottom) - 1) * 100,
        }))
      );
      setText("chart-kicker", "FROM MEASURED BOTTOM · DAILY");
      setText("chart-title", `${asset.label} · BOTTOM TO NOW`);
    }

    chart.timeScale().fitContent();

    const last = hourSeries[hourSeries.length - 1];
    const when = last ? new Date(last.t * 1000).toISOString().replace("T", " ").slice(0, 16) + "Z" : "—";
    const proof = $("chart-proof");
    if (proof) {
      proof.innerHTML =
        `${hourSeries.length} hourly candles · last close ${fmtPrice(last?.c)} @ ${when} · ` +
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

  function apply(assetKey, payload) {
    const asset = ASSETS[assetKey];
    const { quote, days, hours, bottom } = payload;
    const series = days?.length ? days : hours;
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
    setText("performance-context", `SINCE THE MEASURED ${asset.label} BOTTOM`);
    setText("cycle-title", `${asset.label} CYCLE PROGRESS`);
    setText("pulse-label", `24H ${asset.label} PULSE`);
    setText("pulse-change", fmtPct(quote.change24h));

    const dayUp = Number.isFinite(quote.change24h) ? quote.change24h >= 0 : up;
    setTone($("performance-direction"), up);
    setTone($("bottom-performance"), up);
    setTone($("bottom-multiple"), up);
    setTone($("pulse-change"), dayUp);
    $("bottom-performance")?.closest(".card")?.classList.toggle("is-up", up);
    $("bottom-performance")?.closest(".card")?.classList.toggle("is-down", !up);
    $("pulse-change")?.closest(".pulse")?.classList.toggle("is-up", dayUp);
    $("pulse-change")?.closest(".pulse")?.classList.toggle("is-down", !dayUp);

    const logo = $("brand-asset-logo");
    if (logo) logo.src = asset.logo;

    updateChart({ ...payload, asset, series }, up);
    updateCycle(multiple);
    syncModeButtons();

    setStatus(
      `<strong>LIVE</strong> · public DexScreener + GeckoTerminal · bottom ${fmtPrice(bottom)} · ` +
        `<a href="${quote.url || asset.dexUrl}" target="_blank" rel="noopener noreferrer">pair</a>`,
      "ok"
    );
    document.title = `${asset.label} From The Bottom · ${SITE}`;

    if ($("share-dialog")?.open) renderShareCard(assetKey, shareMode);
    syncShareModeButtons();
  }

  async function refresh(assetKey = current) {
    const asset = ASSETS[assetKey];
    if (!asset) return;
    current = assetKey;
    markTabs(assetKey);
    setStatus(`Loading ${asset.label}…`, "loading");

    try {
      const [quote, days, hours] = await Promise.all([
        loadQuote(asset),
        loadOhlcv(asset, "day", OHLCV_DAY_LIMIT),
        loadOhlcv(asset, "hour", OHLCV_HOUR_LIMIT).catch(() => []),
      ]);
      if (!Number.isFinite(quote.priceUsd) || quote.priceUsd <= 0) {
        throw new Error("bad price");
      }
      const seriesForBottom = days.length ? days : hours;
      const bottom = resolveBottom(asset, seriesForBottom);
      const payload = { quote, days, hours, bottom, at: Date.now() };
      cache.set(assetKey, payload);
      apply(assetKey, payload);
    } catch (err) {
      console.error("[live]", assetKey, err);
      const cached = cache.get(assetKey);
      if (cached) {
        apply(assetKey, cached);
        setStatus(`Cached ${asset.label} · feed error: ${err.message || err}`, "error");
      } else {
        setStatus(`Price feed error for ${asset.label}: ${err.message || err}`, "error");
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
      return { g0: "#3a0a7a", g1: "#1450d0", g2: "#39c7ff", line: "#9ef0ff", pill: "rgba(10, 30, 90, 0.55)" };
    }
    if (theme === "meme") {
      return { g0: "#05324a", g1: "#0b6e8a", g2: "#2fe0c0", line: "#ffe566", pill: "rgba(8, 40, 70, 0.55)" };
    }
    return { g0: "#7a0018", g1: "#d4004a", g2: "#ff4d9a", line: "#ff9ec0", pill: "rgba(40, 0, 18, 0.55)" };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSpark(ctx, pts, x, y, w, h, color) {
    if (!pts.length) return;
    const xs = pts.map((_, i) => x + (i / (pts.length - 1 || 1)) * w);
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = Math.max(max - min, 1e-12);
    const ys = pts.map((v) => y + h - ((v - min) / span) * h);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    xs.forEach((px, i) => (i ? ctx.lineTo(px, ys[i]) : ctx.moveTo(px, ys[i])));
    ctx.stroke();
    const lx = xs[xs.length - 1];
    const ly = ys[ys.length - 1];
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(lx, ly, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, c.g2);
    grad.addColorStop(0.45, c.g1);
    grad.addColorStop(1, c.g0);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    for (let i = -4; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 110, 0);
      ctx.lineTo(i * 110 + 420, H);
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
      ctx.drawImage(logo, 48, 42, 72, 72);
      ctx.drawImage(logo, W - 360, H - 360, 340, 340);
    }

    ctx.fillStyle = "#fff";
    ctx.font = "800 42px Sora, Manrope, sans-serif";
    ctx.fillText(asset.label, 140, 78);
    ctx.globalAlpha = 0.85;
    ctx.font = "700 16px Manrope, sans-serif";
    ctx.fillText(asset.tagline, 140, 108);
    ctx.globalAlpha = 1;

    const value = mode === "bottom" ? perfPct : today;
    const up = value >= 0;
    let title;
    if (mode === "today" && asset.theme === "meme") title = `${asset.label} 24H`;
    else if (mode === "bottom" && asset.theme === "pls") title = up ? "PLS IS PULSING" : "PLS IS COOLING";
    else title = up ? asset.shareTitleUp : asset.shareTitleDown;

    ctx.font = "800 54px Sora, Manrope, sans-serif";
    ctx.fillText(title, 56, 220);
    ctx.fillStyle = up ? "#3dff9a" : "#ffffff";
    ctx.font = "800 120px Sora, Manrope, sans-serif";
    ctx.fillText(fmtPct(value), 56, 340);
    ctx.fillStyle = "#fff";

    const pillText =
      mode === "today"
        ? asset.theme === "meme"
          ? "LIVE DAILY MOVE"
          : "TODAY"
        : `${fmtMult(multiple)} FROM BOTTOM`;
    ctx.font = "800 22px Manrope, sans-serif";
    const pw = ctx.measureText(pillText).width + 56;
    ctx.fillStyle = c.pill;
    roundRect(ctx, 56, 370, pw, 44, 22);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText("▲  " + pillText, 74, 399);

    const sparkSrc = (payload.hours?.length ? payload.hours : payload.days) || [];
    drawSpark(ctx, sparkSrc.map((p) => p.c).slice(-40), 48, 450, W - 420, 140, c.line);

    ctx.fillStyle = "rgba(0,0,0,0.45)";
    roundRect(ctx, 48, H - 78, 480, 44, 22);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "700 14px Manrope, sans-serif";
    ctx.fillText("SHARED VIA", 78, H - 50);
    ctx.fillStyle = "#fff";
    ctx.font = "800 18px Manrope, sans-serif";
    ctx.fillText(SITE.toUpperCase(), 180, H - 50);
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
    if (!cache.get(current)) await refresh(current);
    syncShareModeButtons();
    dialog.showModal();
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
    $("mode-usd")?.addEventListener("click", () => {
      chartMode = "usd";
      syncModeButtons();
      const payload = cache.get(current);
      if (payload) apply(current, payload);
    });
    $("mode-bottom")?.addEventListener("click", () => {
      chartMode = "bottom";
      syncModeButtons();
      const payload = cache.get(current);
      if (payload) apply(current, payload);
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
      syncModeButtons();
      refresh("HEX");
      timer = window.setInterval(() => refresh(current), REFRESH_MS);
    };
    start();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.TBCLive = { refresh, ASSETS, openShare, renderShareCard };
})();
