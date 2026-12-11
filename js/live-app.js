/** Apply data, tabs, refresh loop. */
(() => {
  "use strict";

  const L = window.FTB_LIVE;
  if (!L) throw new Error("FTB_LIVE missing — load js/live-format.js first");
  L.updateCycle = function updateCycle(multiple) {
    const pctOfTarget = Math.min(100, (multiple / L.TARGET_MULTIPLE) * 100);
    L.setText(
      "cycle-progress-percent",
      pctOfTarget < 0.01 ? pctOfTarget.toFixed(3) + "%" : pctOfTarget.toFixed(2) + "%"
    );
    const fill = L.$("cycle-fill");
    const thumb = L.$("cycle-thumb");
    const meter = L.$("cycle-progress-meter");
    if (fill) fill.style.width = Math.max(0.8, pctOfTarget) + "%";
    if (thumb) {
      thumb.textContent = L.fmtMult(multiple);
      thumb.style.left = Math.max(2, Math.min(98, pctOfTarget)) + "%";
    }
    if (meter) {
      meter.setAttribute("aria-label", "Cycle progress toward 10,000× from all-time low");
      meter.setAttribute("aria-valuenow", String(Math.round(pctOfTarget * 1000) / 1000));
      meter.setAttribute(
        "aria-valuetext",
        `${L.fmtMult(multiple)} · ${pctOfTarget < 0.01 ? pctOfTarget.toFixed(3) : pctOfTarget.toFixed(2)} percent of 10,000x`
      );
    }
  }

  L.markTabs = function markTabs(assetKey) {
    document.querySelectorAll('[role="tab"]').forEach((btn) => {
      const on = btn.getAttribute("data-asset") === assetKey;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
    });
  }

  L.normalizeAssetKey = function normalizeAssetKey(raw) {
    if (!raw) return null;
    const s = String(raw).trim().replace(/^#/, "");
    if (L.ASSETS[s]) return s;
    const lower = s.toLowerCase();
    for (const k of Object.keys(L.ASSETS)) {
      if (k.toLowerCase() === lower) return k;
      if (L.ASSETS[k].symbol.toLowerCase() === lower) return k;
      if (L.ASSETS[k].label.toLowerCase() === lower) return k;
    }
    return null;
  }

  /** Stay on the same asset across browser refresh — hash only, no navigation. */
  L.readAssetFromUrl = function readAssetFromUrl() {
    const hash = (location.hash || "").replace(/^#/, "").split(/[?&]/)[0];
    const fromHash = L.normalizeAssetKey(hash);
    if (fromHash) return fromHash;
    try {
      return L.normalizeAssetKey(new URLSearchParams(location.search).get("asset"));
    } catch (_) {
      return null;
    }
  }

  L.writeAssetToUrl = function writeAssetToUrl(assetKey) {
    if (!L.ASSETS[assetKey]) return;
    const next = location.pathname + "#" + assetKey;
    if (location.pathname + location.hash === next && !location.search) return;
    history.replaceState(null, "", next);
  }

  L.apply = function apply(assetKey, payload) {
    const asset = L.ASSETS[assetKey];
    const quote = payload.quote;
    if (!quote || !Number.isFinite(quote.priceUsd) || quote.priceUsd <= 0) return;
    const days = payload.days || [];
    if (!L.isDenseDays(days)) return;
    payload = { ...payload, quote, days };
    const series = L.chartBars(payload);
    const fact = L.bottomFact(days);
    const bottom = fact.price;
    if (!Number.isFinite(bottom) || bottom <= 0) return;
    payload = { ...payload, bottom, bottomTime: fact.time };
    L.cache.set(assetKey, payload);
    L.paintMarketsAfterApply?.(assetKey);

    // Markets overview always keeps the HEX shell — do not let a leftover chart
    // tab (e.g. INC) repaint theme/masthead while cards refresh.
    if (L.viewMode === "markets") return;

    const price = quote.priceUsd;
    const multiple = price / bottom;
    const perfPct = (multiple - 1) * 100;
    const up = perfPct >= 0;

    L.setText("brand-subtitle", asset.subtitle);
    L.setText("asset-price-label", asset.label);
    L.setText("top-price", L.fmtPrice(price));
    L.setText("performance-direction", up ? asset.upCopy : asset.downCopy);
    L.setText("bottom-performance", L.fmtPct(perfPct));
    L.setText("bottom-multiple", L.fmtMult(multiple));
    L.setText("performance-context", L.atlLine(bottom, fact.time));
    L.setText("multiple-context", `FROM ${L.fmtDay(fact.time)}`);
    L.setText("cycle-kicker", asset.cycleKicker || "THE 10,000X CLIMB");
    L.setText("cycle-title", `${asset.label} CYCLE PROGRESS`);
    L.setText("pulse-label", `24H ${asset.label} PULSE`);
    L.setText("pulse-change", L.fmtPct(quote.change24h));

    L.setAssetTheme(asset.theme);
    L.$("bottom-performance")?.closest(".card")?.classList.add("is-brand");
    L.$("bottom-performance")?.closest(".card")?.classList.remove("is-up", "is-down");
    L.$("pulse-change")?.closest(".pulse")?.classList.add("is-brand");
    L.$("pulse-change")?.closest(".pulse")?.classList.remove("is-up", "is-down");

    L.setBrandLogo(asset);

    L.updateChart({ ...payload, asset, series }, up);
    L.updateCycle(multiple);

    L.setStatusLive(
      [{ strong: "LIVE" }, ` · DexScreener · ${L.atlLine(bottom, fact.time)} ·`],
      quote.url || asset.dexUrl,
      "pair",
      "ok"
    );
    document.title = `${asset.label} From The Bottom · ${L.SITE}`;

    if (L.$("share-dialog")?.open) L.renderShareCard(assetKey, L.shareMode);
    L.syncShareModeButtons();
  }

  L.paintFromDex = function paintFromDex(assetKey, quote) {
    const asset = L.ASSETS[assetKey];
    if (!asset || !quote) return;
    const prev = L.cache.get(assetKey);
    const hasRealDays = !!(L.isRealCandleSource(prev?.candleSource) && L.isDenseDays(prev.days));
    if (!hasRealDays) {
      L.cache.set(assetKey, {
        quote,
        days: prev?.days || [],
        bottom: prev?.bottom,
        at: Date.now(),
        candleSource: prev?.candleSource || "",
        candlesAt: prev?.candlesAt || 0,
      });
      // Only blank while truly empty — never wipe a L.chart that already painted
      if (L.current === assetKey && !L.isDenseDays(prev?.days)) {
        L.setText("chart-title", `${asset.label} · LOADING`);
        L.setText("chart-kicker", "LOADING DAILY HISTORY");
      }
      return;
    }
    const days = prev.days;
    const bottom = L.resolveBottom(asset, days);
    const payload = {
      quote,
      days,
      bottom,
      at: Date.now(),
      candleSource: prev.candleSource,
      candlesAt: prev.candlesAt || 0,
    };
    L.cache.set(assetKey, payload);
    if (L.current === assetKey) L.apply(assetKey, payload);
  }

  L.enrichCandles = async function enrichCandles(assetKey, quote) {
    const asset = L.ASSETS[assetKey];
    if (!asset || !quote) return;
    const key = assetKey + ":ohlcv";
    if (L.candleInflight.has(key)) return;
    const prev = L.cache.get(assetKey);
    if (
      L.isRealCandleSource(prev?.candleSource) &&
      prev.candlesAt &&
      Date.now() - prev.candlesAt < L.CANDLE_TTL_MS &&
      L.isDenseDays(prev.days)
    ) {
      if (L.current === assetKey) L.apply(assetKey, { ...prev, quote });
      return;
    }

    L.candleInflight.add(key);
    try {
      const got = await L.loadCandlesForMode(assetKey, quote);
      if (!got.days.length) {
        if (L.current === assetKey && !L.isDenseDays(prev?.days)) {
          L.setStatus(`Waiting on DexScreener daily candles for ${asset.label}…`, "loading");
          L.setText("chart-title", `${asset.label} · WAITING ON CANDLES`);
        }
        return;
      }

      const days = L.mergeDays(prev?.days, got.days);
      const bottom = L.resolveBottom(asset, days);
      const payload = {
        quote,
        days,
        bottom,
        at: Date.now(),
        candlesAt: Date.now(),
        candleSource: got.source || "dex",
      };
      // Always keep the bag even if the user already switched tabs
      L.cache.set(assetKey, payload);
      L.saveStoredCandles(assetKey, payload);
      if (L.current === assetKey) L.apply(assetKey, payload);
    } finally {
      L.candleInflight.delete(key);
    }
  }

  L.refresh = async function refresh(assetKey = L.current) {
    const asset = L.ASSETS[assetKey];
    if (!asset) return;
    if (L.viewMode === "markets") L.setViewMode("chart", { skipRefresh: true });
    const gen = ++L.loadGen;
    const switching = L.current !== assetKey;

    L.current = assetKey;
    L.markTabs(assetKey);
    L.writeAssetToUrl(assetKey);
    let cached = L.cache.get(assetKey);
    if (!cached) {
      const stored = L.loadStoredCandles(assetKey);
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
        L.cache.set(assetKey, cached);
      }
    }
    const hasDense = !!(L.isRealCandleSource(cached?.candleSource) && L.isDenseDays(cached?.days));
    if (switching) {
      L.stopReveal();
      L.lastRevealSig = "";
      // Don't flash an empty pane if we can paint cache immediately
      if (!hasDense) L.clearChartSeries();
    }
    if (cached && (cached.quote?.priceUsd > 0 || hasDense)) {
      L.apply(assetKey, cached);
    } else {
      L.clearUi(asset);
      L.setStatus(`Loading ${asset.label}…`, "loading");
    }

    try {
      const quote = await L.loadQuote(asset);
      if (gen !== L.loadGen || L.current !== assetKey) return;
      if (!Number.isFinite(quote.priceUsd) || quote.priceUsd <= 0) {
        throw new Error("bad price");
      }
      if (L.current === assetKey) {
        L.paintFromDex(assetKey, quote);
        L.enrichCandles(assetKey, quote);
      }
    } catch (err) {
      console.error("[live] dex", assetKey, err);
      if (gen !== L.loadGen || L.current !== assetKey) return;
      const hit = L.cache.get(assetKey);
      if (hit?.quote?.priceUsd > 0 || hit?.days?.length) {
        L.apply(assetKey, hit);
        L.setStatus(`Showing last good ${asset.label} · Dex delayed`, "loading");
      } else {
        L.clearUi(asset);
        L.setStatus(`DexScreener error for ${asset.label}: ${err.message || err}`, "error");
      }
    }
  }

})();
