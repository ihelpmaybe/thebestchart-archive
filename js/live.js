/**
 * Live THEBESTCHART engine — DexScreener prices, GeckoTerminal OHLCV, share cards.
 */
(() => {
  "use strict";

  const TARGET_MULTIPLE = 10000;
  const OHLCV_LIMIT = 120;
  const REFRESH_MS = 60_000;
  const PLOT = { x0: 40, x1: 940, y0: 28, y1: 280 };

  const ASSETS = {
    HEX: {
      symbol: "HEX",
      label: "HEX",
      subtitle: "HEX THE BETTER BITCOIN",
      token: "0x2b591e99afe9f32eaa6214f7b7629768c40eeb39",
      pool: "0xf1f4ee610b2babb05c635f726ef8b0c568c8dc65",
      chain: "pulsechain",
      measuredBottom: 0.00068675,
      upCopy: "HEX IS UP",
      downCopy: "HEX IS DOWN",
      shareTitleUp: "HEX IS UP",
      shareTitleDown: "HEX IS DOWN",
      tagline: "POWERING THE FUTURE OF DEFI",
      theme: "hex",
      logo: "assets/hex-3d-token-v5.webp",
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
      shareTitleUp: "PLS IS PULSING",
      shareTitleDown: "PLS IS COOLING",
      tagline: "POWERING THE FUTURE OF DEFI",
      theme: "pls",
      logo: "assets/hex-3d-token-v5.webp",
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
      shareTitleUp: "PLSX IS UP",
      shareTitleDown: "PLSX IS DOWN",
      tagline: "POWERING THE FUTURE OF DEFI",
      theme: "pls",
      logo: "assets/hex-3d-token-v5.webp",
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
      shareTitleUp: "INC IS UP",
      shareTitleDown: "INC IS DOWN",
      tagline: "POWERING THE FUTURE OF DEFI",
      theme: "hex",
      logo: "assets/hex-3d-token-v5.webp",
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
      shareTitleUp: "pDAI 24H",
      shareTitleDown: "pDAI 24H",
      tagline: "POWERING THE FUTURE OF DEFI",
      theme: "meme",
      logo: "assets/tbc-app-icon-512.png",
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
      shareTitleUp: "pCOCK 24H",
      shareTitleDown: "pCOCK 24H",
      tagline: "POWERING THE FUTURE OF DEFI",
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
    return list
      .map((row) => ({ t: row[0], c: Number(row[4]), l: Number(row[3]) }))
      .filter((p) => Number.isFinite(p.c) && p.c > 0)
      .reverse();
  }

  function resolveBottom(asset, series) {
    const seriesLow = Math.min(...series.map((p) => Math.min(p.c, p.l || p.c)));
    if (Number.isFinite(asset.measuredBottom) && asset.measuredBottom > 0) {
      return asset.measuredBottom;
    }
    return seriesLow;
  }

  function buildPath(series, bottom) {
    const n = series.length;
    if (n < 2) return { line: "", area: "", maxPct: 0, minPct: 0, pts: [] };

    const pcts = series.map((p) => ((p.c / bottom) - 1) * 100);
    const maxPct = Math.max(...pcts, 0);
    const minPct = Math.min(...pcts, 0);
    const span = Math.max(maxPct - minPct, 1);
    const { x0, x1, y0, y1 } = PLOT;
    const w = x1 - x0;
    const h = y1 - y0;

    const pts = pcts.map((pct, i) => {
      const x = x0 + (i / (n - 1)) * w;
      const y = y1 - ((pct - minPct) / span) * h;
      return { x, y, pct, t: series[i].t, price: series[i].c };
    });

    const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const area =
      `M${pts[0].x.toFixed(1)} ${y1.toFixed(1)} ` +
      pts.map((p) => `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") +
      ` L${pts[pts.length - 1].x.toFixed(1)} ${y1.toFixed(1)} Z`;

    return { line, area, maxPct, minPct, pts };
  }

  function drawGrid() {
    const g = $("grid");
    if (!g) return;
    g.innerHTML = "";
    const { x0, x1, y0, y1 } = PLOT;
    for (let i = 0; i <= 5; i++) {
      const y = y0 + ((y1 - y0) * i) / 5;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(x0));
      line.setAttribute("x2", String(x1));
      line.setAttribute("y1", String(y));
      line.setAttribute("y2", String(y));
      g.appendChild(line);
    }
  }

  function updateChart(pathData) {
    const area = $("live-area");
    const glow = $("live-glow");
    const line = $("live-line");
    const dot = $("live-endpoint");
    if (area) area.setAttribute("d", pathData.area || "");
    if (glow) glow.setAttribute("d", pathData.line || "");
    if (line) line.setAttribute("d", pathData.line || "");
    const last = pathData.pts[pathData.pts.length - 1];
    if (dot && last) {
      dot.setAttribute("cx", String(last.x));
      dot.setAttribute("cy", String(last.y));
    }

    const span = Math.max(pathData.maxPct - pathData.minPct, 1);
    for (let i = 0; i <= 5; i++) {
      const pct = pathData.maxPct - (span * i) / 5;
      setText("yaxis-" + (5 - i), i === 5 && Math.abs(pct) < 0.05 ? "+0%" : fmtPct(pct, 0));
    }
  }

  function updateDates(series) {
    const host = $("chart-dates");
    if (!host || series.length < 2) return;
    const ticks = 6;
    const parts = [];
    for (let i = 0; i < ticks; i++) {
      const idx = Math.round((i / (ticks - 1)) * (series.length - 1));
      parts.push(`<span>${fmtDay(series[idx].t)}</span>`);
    }
    host.innerHTML = parts.join("");
  }

  function updateCycle(multiple) {
    const pctOfTarget = Math.min(100, (multiple / TARGET_MULTIPLE) * 100);
    setText("cycle-progress-percent", pctOfTarget < 0.01 ? pctOfTarget.toFixed(3) + "%" : pctOfTarget.toFixed(2) + "%");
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
    const { quote, series, bottom } = payload;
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
    setText("chart-title", `${asset.label} · BOTTOM TO NOW`);
    setText("chart-kicker", `THE ${asset.label} PERFORMANCE CHART`);
    setText("pulse-label", `24H ${asset.label} PULSE`);
    setText("pulse-change", fmtPct(quote.change24h));

    const logo = $("brand-asset-logo");
    if (logo) logo.src = asset.logo;

    const pathData = buildPath(series, bottom);
    updateChart(pathData);
    updateDates(series);
    updateCycle(multiple);

    setStatus(
      `<strong>LIVE</strong> · DexScreener · GeckoTerminal · bottom ${fmtPrice(bottom)} · ` +
        `<a href="${quote.url || asset.dexUrl}" target="_blank" rel="noopener">pair</a>`,
      "ok"
    );
    document.title = `THEBESTCHART.COM · ${asset.label} From The Bottom`;

    if ($("share-dialog")?.open) renderShareCard(assetKey, shareMode);
    syncShareModeButtons();
  }

  function syncShareModeButtons() {
    $("share-today")?.setAttribute("aria-pressed", shareMode === "today" ? "true" : "false");
    $("share-bottom")?.setAttribute("aria-pressed", shareMode === "bottom" ? "true" : "false");
  }

  async function refresh(assetKey = current) {
    const asset = ASSETS[assetKey];
    if (!asset) return;
    current = assetKey;
    markTabs(assetKey);
    setStatus(`Loading ${asset.label}…`, "loading");

    try {
      const [quote, series] = await Promise.all([loadQuote(asset), loadHistory(asset)]);
      const bottom = resolveBottom(asset, series);
      const payload = { quote, series, bottom, at: Date.now() };
      cache.set(assetKey, payload);
      apply(assetKey, payload);
    } catch (err) {
      console.error("[live]", assetKey, err);
      const cached = cache.get(assetKey);
      if (cached) {
        apply(assetKey, cached);
        setStatus(`Using cached ${asset.label} · last error: ${err.message || err}`, "error");
      } else {
        setStatus(`Live feed error for ${asset.label}: ${err.message || err}`, "error");
      }
    }
  }

  function loadImage(src) {
    if (imgCache.has(src)) return Promise.resolve(imgCache.get(src));
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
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
        g0: "#3a0a7a",
        g1: "#1450d0",
        g2: "#39c7ff",
        line: "#9ef0ff",
        pill: "rgba(10, 30, 90, 0.55)",
      };
    }
    if (theme === "meme") {
      return {
        g0: "#05324a",
        g1: "#0b6e8a",
        g2: "#2fe0c0",
        line: "#ffe566",
        pill: "rgba(8, 40, 70, 0.55)",
      };
    }
    return {
      g0: "#7a0018",
      g1: "#d4004a",
      g2: "#ff4d9a",
      line: "#ff9ec0",
      pill: "rgba(40, 0, 18, 0.55)",
    };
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
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx, y + h + 8);
    ctx.stroke();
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

    // diagonal streaks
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
    if (mode === "today" && asset.theme === "meme") {
      title = `${asset.label} 24H`;
    } else if (mode === "bottom" && asset.theme === "pls") {
      title = up ? "PLS IS PULSING" : "PLS IS COOLING";
    } else {
      title = up ? asset.shareTitleUp : asset.shareTitleDown;
    }
    const big = fmtPct(value);

    ctx.font = "800 54px Sora, Manrope, sans-serif";
    ctx.fillText(title, 56, 220);
    ctx.font = "800 120px Sora, Manrope, sans-serif";
    ctx.fillText(big, 56, 340);

    // pill
    const pillText =
      mode === "today"
        ? asset.theme === "meme"
          ? "LIVE DAILY MOVE"
          : "TODAY"
        : `${fmtMult(multiple)} FROM BOTTOM`;
    ctx.font = "800 22px Manrope, sans-serif";
    const pw = ctx.measureText(pillText).width + 56;
    const px = 56;
    const py = 370;
    ctx.fillStyle = c.pill;
    roundRect(ctx, px, py, pw, 44, 22);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText("▲  " + pillText, px + 18, py + 29);

    // sparkline from history closes
    const closes = payload.series.map((p) => p.c);
    drawSpark(ctx, closes.slice(-40), 48, 450, W - 420, 140, c.line);

    // footer pill
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    roundRect(ctx, 48, H - 78, 420, 44, 22);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "700 14px Manrope, sans-serif";
    ctx.fillText("SHARED VIA", 78, H - 50);
    ctx.fillStyle = "#fff";
    ctx.font = "800 18px Manrope, sans-serif";
    ctx.fillText("THEBESTCHART.COM", 180, H - 50);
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
    a.download = `thebestchart-${current}-${shareMode}.png`;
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
    setStatus("Share card copied to clipboard", "ok");
  }

  function wire() {
    document.querySelectorAll('[role="tab"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-asset");
        if (key) refresh(key);
      });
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
    drawGrid();
    wire();
    refresh("HEX");
    timer = window.setInterval(() => refresh(current), REFRESH_MS);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.TBCLive = { refresh, ASSETS, openShare, renderShareCard };
})();
