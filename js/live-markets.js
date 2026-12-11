/** Markets overview — 2×3 CORE cards (price · change · from-the-low). */
(() => {
  "use strict";

  const L = window.FTB_LIVE;
  if (!L) throw new Error("FTB_LIVE missing — load js/live-format.js first");

  L.CORE_KEYS ??= ["HEX", "eHEX", "PLS", "PLSX", "INC", "ProveX"];
  L.viewMode ??= "chart";
  L.marketsInflight ??= false;

  L.isMarketsHash = function isMarketsHash() {
    const hash = (location.hash || "").replace(/^#/, "").split(/[?&]/)[0];
    return /^markets?$/i.test(hash);
  };

  L.writeMarketsToUrl = function writeMarketsToUrl() {
    const next = location.pathname + "#markets";
    if (location.pathname + location.hash === next && !location.search) return;
    history.replaceState(null, "", next);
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
      L.setBrandLogo(null);
      L.setAssetTheme("hex");
      L.paintMarketsGrid();
      if (!skipRefresh) L.refreshMarkets();
    } else {
      // Chart was display:none while Markets was open — force a size pass.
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

  /** Tiny from-the-low sparkline (SVG) — last ~90 daily closes as % above bottom. */
  L.marketSparkSvg = function marketSparkSvg(days, bottom) {
    if (!L.isDenseDays(days) || !(bottom > 0)) {
      return `<svg class="market-card-spark" viewBox="0 0 120 36" width="120" height="36" aria-hidden="true"></svg>`;
    }
    const slice = days.slice(-90);
    const vals = slice
      .map((d) => {
        const c = Number(d.c);
        return c > 0 ? (c / bottom - 1) * 100 : NaN;
      })
      .filter((v) => Number.isFinite(v));
    if (vals.length < 2) {
      return `<svg class="market-card-spark" viewBox="0 0 120 36" width="120" height="36" aria-hidden="true"></svg>`;
    }
    let min = Math.min(...vals);
    let max = Math.max(...vals);
    if (max - min < 1e-9) {
      min -= 1;
      max += 1;
    }
    const w = 120;
    const h = 36;
    const pad = 2;
    const pts = vals
      .map((v, i) => {
        const x = pad + (i / (vals.length - 1)) * (w - pad * 2);
        const y = pad + (1 - (v - min) / (max - min)) * (h - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    const up = vals[vals.length - 1] >= vals[0];
    const stroke = up ? "#3dff9a" : "#ff4d6d";
    return [
      `<svg class="market-card-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">`,
      `<polyline fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"></polyline>`,
      `</svg>`,
    ].join("");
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
          ? `<img class="market-card-logo" src="${asset.logo}" width="40" height="40" alt="" decoding="async">`
          : `<span class="market-card-logo market-card-logo--empty" aria-hidden="true"></span>`,
        `<span class="market-card-meta">`,
        `<span class="market-card-sym">${asset.label}</span>`,
        `<span class="market-card-chg" data-role="chg">—</span>`,
        `</span>`,
        `</span>`,
        `<span class="market-card-price" data-role="price">—</span>`,
        `<span class="market-card-spark-wrap" data-role="spark"></span>`,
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
    const change = payload?.quote?.change24h;
    let bottom = payload?.bottom;
    if ((!Number.isFinite(bottom) || bottom <= 0) && L.isDenseDays(payload?.days)) {
      bottom = L.resolveBottom(asset, payload.days);
    }
    let multiple = NaN;
    if (Number.isFinite(price) && price > 0 && Number.isFinite(bottom) && bottom > 0) {
      multiple = price / bottom;
    }

    if (priceEl) priceEl.textContent = L.fmtPrice(price);
    if (chgEl) {
      chgEl.textContent = Number.isFinite(change) ? L.fmtPct(change) : "—";
      chgEl.classList.toggle("is-up", Number.isFinite(change) && change >= 0);
      chgEl.classList.toggle("is-down", Number.isFinite(change) && change < 0);
    }
    if (multEl) {
      multEl.textContent = Number.isFinite(multiple)
        ? `${L.fmtMult(multiple)} FROM THE LOW`
        : "— FROM THE LOW";
    }
    if (sparkEl) {
      sparkEl.innerHTML = L.marketSparkSvg(payload?.days, bottom);
    }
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
    L.paintMarketCard(assetKey);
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
      L.paintMarketCard(assetKey);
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
        L.setStatusLive([{ strong: "LIVE" }, " · CORE markets · DexScreener"], null, null, "ok");
      }
    } finally {
      L.marketsInflight = false;
    }
  };

  /** Hook: keep overview cards fresh when the active chart asset updates. */
  L.paintMarketsAfterApply = function paintMarketsAfterApply(assetKey) {
    if (!L.CORE_KEYS.includes(assetKey)) return;
    L.paintMarketCard(assetKey);
  };
})();
