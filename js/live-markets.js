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
        `<svg class="market-card-spark is-empty" data-role="spark" viewBox="0 0 120 36" aria-hidden="true"></svg>`,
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

  L.sparkValuesForCard = function sparkValuesForCard(payload) {
    const range = L.marketsRange || "24h";
    const days = payload?.days;
    if (L.isDenseDays(days)) {
      let take = 30;
      if (range === "7d") take = 7;
      else if (range === "30d") take = 30;
      else if (range === "6m") take = 182;
      else if (range === "1y") take = 365;
      else if (range === "atl") take = days.length;
      else if (range === "24h") take = 14;
      const slice = days.slice(-Math.min(take, days.length));
      return slice.map((d) => Number(d.c)).filter((c) => c > 0);
    }
    const quote = payload?.quote;
    if (!quote || !(quote.priceUsd > 0)) return [];
    return (L.sparkFromDex?.(quote) || []).map((d) => Number(d.c)).filter((c) => c > 0);
  };

  L.paintMarketSpark = function paintMarketSpark(svg, values, up) {
    if (!svg) return;
    if (!values || values.length < 2) {
      svg.innerHTML = "";
      svg.classList.add("is-empty");
      return;
    }
    const w = 120;
    const h = 36;
    let min = Infinity;
    let max = -Infinity;
    for (const v of values) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const span = max - min || 1;
    const pts = values
      .map((v, i) => {
        const x = (i / (values.length - 1)) * w;
        const y = h - ((v - min) / span) * (h - 6) - 3;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    const stroke = up ? "#3dff9a" : "#ff4d6d";
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = `<polyline fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"></polyline>`;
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
    const up = Number.isFinite(change) ? change >= 0 : true;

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
    L.paintMarketSpark(sparkEl, L.sparkValuesForCard(payload), up);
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
