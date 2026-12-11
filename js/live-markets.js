/** Markets overview — Pulse Check–style CORE cards (incl. pDAI + pCOCK). */
(() => {
  "use strict";

  const L = window.FTB_LIVE;
  if (!L) throw new Error("FTB_LIVE missing — load js/live-format.js first");

  L.CORE_KEYS ??= ["HEX", "eHEX", "PLS", "PLSX", "INC", "ProveX", "pDAI", "pCOCK"];
  L.viewMode ??= "chart";
  L.marketsInflight ??= false;
  L.marketsRange ??= "24h";

  const RANGE_DAYS = { "7d": 7, "30d": 30, "6m": 182, "1y": 365 };

  L.isMarketsHash = function isMarketsHash() {
    const hash = (location.hash || "").replace(/^#/, "").split(/[?&]/)[0];
    return /^markets?$/i.test(hash);
  };

  L.writeMarketsToUrl = function writeMarketsToUrl() {
    const next = location.pathname + "#markets";
    if (location.pathname + location.hash === next && !location.search) return;
    history.replaceState(null, "", next);
  };

  L.setMarketsRange = function setMarketsRange(range) {
    const next = String(range || "24h").toLowerCase();
    if (!["24h", "7d", "30d", "6m", "1y", "atl"].includes(next)) return;
    L.marketsRange = next;
    document.querySelectorAll(".range-btn[data-range]").forEach((btn) => {
      const on = btn.getAttribute("data-range") === next;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    L.paintMarketsGrid();
  };

  L.setViewMode = function setViewMode(mode, { skipRefresh } = {}) {
    const next = mode === "markets" ? "markets" : "chart";
    L.viewMode = next;
    const markets = L.$("panel-markets");
    const main = L.$("panel-main");
    const modeMarkets = L.$("mode-markets");
    const modeChart = L.$("mode-chart");
    const onMarkets = next === "markets";

    if (markets) markets.hidden = !onMarkets;
    if (main) main.hidden = onMarkets;
    modeMarkets?.setAttribute("aria-pressed", onMarkets ? "true" : "false");
    modeChart?.setAttribute("aria-pressed", onMarkets ? "false" : "true");
    document.body.classList.toggle("view-markets", onMarkets);
    document.body.classList.toggle("view-chart", !onMarkets);

    if (onMarkets) {
      L.writeMarketsToUrl();
      document.title = `Markets · From The Bottom · ${L.SITE}`;
      L.setText("brand-subtitle", "CORE · ALL FROM THE LOW");
      L.setText("asset-price-label", "MARKETS");
      L.setText("top-price", "overview");
      L.setBrandLogo(L.ASSETS.HEX);
      L.setAssetTheme("hex");
      L.setMarketsRange(L.marketsRange || "24h");
      if (!skipRefresh) L.refreshMarkets();
    } else {
      try {
        const host = L.$("chart-host");
        if (L.chart && host) {
          L.chart.applyOptions({ width: host.clientWidth, height: host.clientHeight });
        }
      } catch (_) {
        /* chart not ready */
      }
      if (!skipRefresh) L.refresh(L.current || "HEX");
    }
  };

  /** % move for the selected markets range. */
  L.marketRangeChange = function marketRangeChange(payload, bottom) {
    const range = L.marketsRange || "24h";
    const price = payload?.quote?.priceUsd;
    if (!(price > 0)) return NaN;

    if (range === "24h") {
      const c = payload?.quote?.change24h;
      return Number.isFinite(c) ? c : NaN;
    }
    if (range === "atl") {
      if (!(bottom > 0)) return NaN;
      return (price / bottom - 1) * 100;
    }
    const daysBack = RANGE_DAYS[range];
    const days = payload?.days;
    if (!daysBack || !L.isDenseDays(days)) return NaN;
    const cutoff = Math.floor(Date.now() / 1000) - daysBack * 86400;
    let prior = null;
    for (let i = days.length - 1; i >= 0; i--) {
      const t = Number(days[i].t);
      const c = Number(days[i].c);
      if (!(t > 0) || !(c > 0)) continue;
      if (t <= cutoff) {
        prior = c;
        break;
      }
      prior = c;
    }
    if (!(prior > 0)) return NaN;
    return ((price - prior) / prior) * 100;
  };

  L.fmtChgArrow = function fmtChgArrow(n) {
    if (!Number.isFinite(n)) return "—";
    const arrow = n >= 0 ? "▲" : "▼";
    return `${arrow} ${Math.abs(n).toFixed(2)}%`;
  };

  L.ensureMarketsGrid = function ensureMarketsGrid() {
    const host = L.$("markets-grid");
    if (!host || host.dataset.ready === "1") return host;
    host.innerHTML = "";
    for (const key of L.CORE_KEYS) {
      const asset = L.ASSETS[key];
      if (!asset) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "market-card";
      btn.dataset.asset = key;
      btn.setAttribute("aria-label", `${asset.label} markets card`);
      btn.innerHTML = [
        `<span class="market-card-top">`,
        asset.logo
          ? `<img class="market-card-logo" src="${asset.logo}" width="44" height="44" alt="" decoding="async">`
          : `<span class="market-card-logo market-card-logo--empty" aria-hidden="true"></span>`,
        `<span class="market-card-meta">`,
        `<span class="market-card-sym">${asset.label}</span>`,
        `<span class="market-card-chg" data-role="chg">—</span>`,
        `</span>`,
        `</span>`,
        `<span class="market-card-price" data-role="price">—</span>`,
        `<svg class="market-card-spark is-empty" data-role="spark" viewBox="0 0 160 44" aria-hidden="true"></svg>`,
        `<span class="market-card-mult" data-role="mult">— FROM THE LOW</span>`,
      ].join("");
      btn.addEventListener("click", () => {
        L.current = key;
        L.setViewMode("chart", { skipRefresh: true });
        L.refresh(key);
      });
      host.appendChild(btn);
    }
    host.dataset.ready = "1";
    return host;
  };

  /** Spark = climb from the ATL bar forward (not a random range window). */
  L.sparkValuesForCard = function sparkValuesForCard(payload) {
    const days = payload?.days;
    if (!L.isDenseDays(days) || typeof L.findBottomIndex !== "function") return [];
    const start = L.findBottomIndex(days);
    if (!(start >= 0) || start >= days.length) return [];
    const slice = days.slice(start);
    const maxPts = 64;
    const picks = [];
    if (slice.length <= maxPts) {
      for (const d of slice) {
        const c = Number(d.c);
        if (c > 0) picks.push(c);
      }
    } else {
      for (let k = 0; k < maxPts; k++) {
        const idx = Math.round((k / (maxPts - 1)) * (slice.length - 1));
        const c = Number(slice[idx]?.c);
        if (c > 0) picks.push(c);
      }
    }
    if (picks.length < 2) return [];
    const bottom = L.bottomFact?.(days)?.price;
    if (Number.isFinite(bottom) && bottom > 0) picks[0] = bottom;
    return picks;
  };

  L.paintMarketSpark = function paintMarketSpark(svg, values, gradId) {
    if (!svg) return;
    if (!values || values.length < 2) {
      svg.innerHTML = "";
      svg.classList.add("is-empty");
      return;
    }
    const w = 160;
    const h = 44;
    let min = Infinity;
    let max = -Infinity;
    for (const v of values) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    // Anchor the floor on the ATL so the climb reads from the bottom.
    min = Math.min(min, values[0]);
    const span = max - min || 1;
    const pad = 3;
    const coords = values.map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = pad + (h - pad * 2) * (1 - (v - min) / span);
      return [x, y];
    });
    const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const last = coords[coords.length - 1];
    const area = `0,${h} ${line} ${last[0].toFixed(1)},${h}`;
    const stroke = "#ff8fab";
    const gid = gradId || "mks";
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = [
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">`,
      `<stop offset="0%" stop-color="${stroke}" stop-opacity="0.45"/>`,
      `<stop offset="100%" stop-color="${stroke}" stop-opacity="0"/>`,
      `</linearGradient></defs>`,
      `<polygon fill="url(#${gid})" points="${area}"></polygon>`,
      `<polyline fill="none" stroke="${stroke}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" points="${line}"></polyline>`,
      `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.6" fill="${stroke}"></circle>`,
    ].join("");
    svg.classList.remove("is-empty");
  };

  L.paintMarketCard = function paintMarketCard(assetKey) {
    const host = L.ensureMarketsGrid();
    if (!host) return;
    const card = host.querySelector(`[data-asset="${assetKey}"]`);
    const asset = L.ASSETS[assetKey];
    if (!card || !asset) return;

    const payload = L.cache.get(assetKey);
    const priceEl = card.querySelector('[data-role="price"]');
    const chgEl = card.querySelector('[data-role="chg"]');
    const multEl = card.querySelector('[data-role="mult"]');
    const sparkEl = card.querySelector('[data-role="spark"]');

    const price = payload?.quote?.priceUsd;
    let bottom = payload?.bottom;
    if ((!Number.isFinite(bottom) || bottom <= 0) && L.isDenseDays(payload?.days)) {
      bottom = L.resolveBottom(asset, payload.days);
    }
    let multiple = NaN;
    if (Number.isFinite(price) && price > 0 && Number.isFinite(bottom) && bottom > 0) {
      multiple = price / bottom;
    }
    const change = L.marketRangeChange(payload, bottom);

    if (priceEl) priceEl.textContent = L.fmtPrice(price);
    if (chgEl) {
      chgEl.textContent = L.fmtChgArrow(change);
      chgEl.classList.toggle("is-up", Number.isFinite(change) && change >= 0);
      chgEl.classList.toggle("is-down", Number.isFinite(change) && change < 0);
    }
    if (multEl) {
      multEl.textContent = Number.isFinite(multiple)
        ? `${L.fmtMult(multiple)} FROM THE LOW`
        : "— FROM THE LOW";
    }
    L.paintMarketSpark(sparkEl, L.sparkValuesForCard(payload), `mks-${assetKey}`);
    card.classList.toggle("is-ready", Number.isFinite(price) && price > 0);
  };

  L.paintMarketsGrid = function paintMarketsGrid() {
    L.ensureMarketsGrid();
    for (const key of L.CORE_KEYS) L.paintMarketCard(key);
  };

  L.seedMarketsCache = function seedMarketsCache(assetKey) {
    if (L.cache.get(assetKey)) return;
    const asset = L.ASSETS[assetKey];
    if (!asset) return;
    const stored = L.loadStoredCandles(assetKey);
    if (!stored?.days?.length) return;
    L.cache.set(assetKey, {
      quote: {
        priceUsd: stored.days[stored.days.length - 1]?.c || 0,
        change24h: NaN,
        url: asset.dexUrl,
        source: "cache",
      },
      days: stored.days,
      bottom: stored.bottom,
      at: stored.candlesAt || Date.now(),
      candlesAt: stored.candlesAt || 0,
      candleSource: stored.candleSource,
    });
  };

  L.refreshOneMarket = async function refreshOneMarket(assetKey) {
    const asset = L.ASSETS[assetKey];
    if (!asset) return;
    L.seedMarketsCache(assetKey);
    try {
      L.paintMarketCard(assetKey);
    } catch (err) {
      console.error("[markets] seed paint", assetKey, err);
    }
    try {
      const quote = await L.loadQuote(asset);
      if (!Number.isFinite(quote.priceUsd) || quote.priceUsd <= 0) return;
      const prev = L.cache.get(assetKey);
      L.cache.set(assetKey, {
        quote,
        days: prev?.days || [],
        bottom: prev?.bottom,
        at: Date.now(),
        candleSource: prev?.candleSource || "",
        candlesAt: prev?.candlesAt || 0,
      });
      L.paintMarketCard(assetKey);
      await L.enrichCandles(assetKey, quote);
      L.paintMarketCard(assetKey);
    } catch (err) {
      console.error("[markets]", assetKey, err);
      try {
        L.paintMarketCard(assetKey);
      } catch (_) {
        /* keep card shell */
      }
    }
  };

  L.refreshMarkets = async function refreshMarkets() {
    if (L.marketsInflight) {
      L.paintMarketsGrid();
      return;
    }
    L.marketsInflight = true;
    L.setStatus("Loading markets…", "loading");
    try {
      for (const key of L.CORE_KEYS) L.seedMarketsCache(key);
      L.paintMarketsGrid();
      await Promise.all(L.CORE_KEYS.map((key) => L.refreshOneMarket(key)));
      if (L.viewMode === "markets") {
        L.setAssetTheme("hex");
        L.setBrandLogo(L.ASSETS.HEX);
        L.setText("brand-subtitle", "CORE · ALL FROM THE LOW");
        L.setText("asset-price-label", "MARKETS");
        L.setText("top-price", "overview");
        L.setStatusLive([{ strong: "LIVE" }, " · CORE markets · DexScreener"], null, null, "ok");
      }
    } finally {
      L.marketsInflight = false;
    }
  };

  L.paintMarketsAfterApply = function paintMarketsAfterApply(assetKey) {
    if (!L.CORE_KEYS.includes(assetKey)) return;
    L.paintMarketCard(assetKey);
  };

  L.wireMarketsRange = function wireMarketsRange() {
    document.querySelectorAll(".range-btn[data-range]").forEach((btn) => {
      btn.addEventListener("click", () => L.setMarketsRange(btn.getAttribute("data-range")));
    });
  };
})();
