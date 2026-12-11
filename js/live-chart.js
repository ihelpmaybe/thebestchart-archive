/** Lightweight Charts setup + series paint. */
(() => {
  "use strict";

  const L = window.FTB_LIVE;
  if (!L) throw new Error("FTB_LIVE missing — load js/live-format.js first");
  L.clearChartSeries = function clearChartSeries() {
    L.stopReveal();
    L.lastRevealSig = "";
    L.lastPinBars = 0;
    try {
      L.candleSeries?.setData([]);
      L.areaSeries?.setData([]);
    } catch (_) {
      /* L.chart not ready */
    }
  }

  L.clearUi = function clearUi(asset) {
    L.setAssetTheme(asset.theme);
    L.clearChartSeries();
    L.setText("brand-subtitle", asset.subtitle);
    L.setText("asset-price-label", asset.label);
    L.setText("top-price", "—");
    L.setText("performance-direction", asset.label);
    L.setText("bottom-performance", "—");
    L.setText("bottom-multiple", "—");
    L.setText("performance-context", "ALL-TIME LOW —");
    L.setText("multiple-context", "FROM THE LOW");
    L.setText("cycle-title", `${asset.label} CYCLE PROGRESS`);
    L.setText("pulse-label", `24H ${asset.label} PULSE`);
    L.setText("pulse-change", "—");
    L.setText("cycle-progress-percent", "—");
    L.setText("chart-title", `${asset.label} · LOADING`);
    L.setText("chart-kicker", "LOADING DAILY HISTORY");
    const proof = L.$("chart-proof");
    if (proof) proof.textContent = "Loading candles…";
    const fill = L.$("cycle-fill");
    const thumb = L.$("cycle-thumb");
    if (fill) fill.style.width = "0.8%";
    if (thumb) {
      thumb.textContent = "—";
      thumb.style.left = "2%";
    }
    ["performance-direction", "bottom-performance", "bottom-multiple", "pulse-change"].forEach((id) => {
      const el = L.$(id);
      el?.classList.remove("is-up", "is-down");
    });
    L.$("bottom-performance")?.closest(".card")?.classList.remove("is-up", "is-down");
    L.$("pulse-change")?.closest(".pulse")?.classList.remove("is-up", "is-down");
    L.setBrandLogo(asset);
  }

  /** Show that asset’s own mark (or hide and keep the slot so the masthead does not jump). */
  L.setBrandLogo = function setBrandLogo(asset) {
    const logo = L.$("brand-asset-logo");
    if (!logo) return;
    if (asset && asset.logo) {
      logo.hidden = false;
      logo.src = asset.logo;
    } else {
      logo.hidden = true;
      logo.removeAttribute("src");
    }
  }

  /** $ bottom is the left-edge wick (daily low). */
  L.resolveBottom = function resolveBottom(_asset, series) {
    return L.bottomFact(series).price;
  }

  L.addSeriesCompat = function addSeriesCompat(kind, opts) {
    const LW = window.LightweightCharts;
    if (kind === "candlestick") {
      if (typeof L.chart.addCandlestickSeries === "function") return L.chart.addCandlestickSeries(opts);
      if (typeof L.chart.addSeries === "function" && LW.CandlestickSeries) {
        return L.chart.addSeries(LW.CandlestickSeries, opts);
      }
    }
    if (kind === "area") {
      if (typeof L.chart.addAreaSeries === "function") return L.chart.addAreaSeries(opts);
      if (typeof L.chart.addSeries === "function" && LW.AreaSeries) {
        return L.chart.addSeries(LW.AreaSeries, opts);
      }
    }
    throw new Error("no " + kind + " series API");
  }

  L.ensureChart = function ensureChart() {
    const host = L.$("chart-host");
    if (!host) return null;
    if (L.chart) return L.chart;
    if (!window.LightweightCharts) {
      L.setStatus("Chart library failed to load", "error");
      return null;
    }

    L.chart = window.LightweightCharts.createChart(host, {
      layout: {
        background: { type: "solid", color: "transparent" },
        textColor: "rgba(255,238,241,0.72)",
        fontFamily: "Manrope, system-ui, sans-serif",
        fontSize: 12,
      },
      localization: {
        priceFormatter: L.fmtAxisPct,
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
    L.candleSeries = L.addSeriesCompat("candlestick", {
      upColor: "#3dff9a",
      downColor: "#ff4d6d",
      borderUpColor: "#3dff9a",
      borderDownColor: "#ff4d6d",
      wickUpColor: "#3dff9a",
      wickDownColor: "#ff4d6d",
      priceScaleId: "unused",
      visible: false,
      priceFormat: L.PCT_PRICE_FORMAT,
    });

    L.areaSeries = L.addSeriesCompat("area", {
      lineColor: "#ff5d8e",
      topColor: "rgba(255, 93, 142, 0.35)",
      bottomColor: "rgba(255, 23, 79, 0.02)",
      lineWidth: 3,
      priceLineVisible: true,
      lastValueVisible: true,
      baseLineVisible: false,
      priceScaleId: "left",
      priceFormat: L.PCT_PRICE_FORMAT,
    });

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      if (!L.chart || !host) return;
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (!L.chart || !host) return;
        L.chart.applyOptions({ width: host.clientWidth, height: host.clientHeight });
        if (L.revealActive) return;
        if (L.lastPinBars > 0) L.pinSeriesToEdges(L.lastPinBars);
      });
    });
    ro.observe(host);
    L.chart.applyOptions({ width: host.clientWidth, height: Math.max(260, host.clientHeight) });
    return L.chart;
  }

  /** Brand line + fill — locked to asset, never flips green/red with performance. */
  L.brandChartColors = function brandChartColors(theme) {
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
  L.setAssetTheme = function setAssetTheme(theme) {
    const t = theme || "hex";
    document.documentElement.dataset.theme = t;
    document.body.dataset.theme = t;
    document.body.classList.remove("tone-up", "tone-down");
    delete document.documentElement.dataset.tone;
    delete document.body.dataset.tone;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", L.brandChartColors(t).meta);
  }

  L.updateChart = function updateChart(payload, up) {
    L.ensureChart();
    if (!L.candleSeries || !L.areaSeries) return;

    const { bottom, quote, asset } = payload;
    const bars = L.chartBars(payload);
    const srcTag = "DEX";

    function writeChartChrome() {
      L.setText("chart-kicker", L.atlLine(bottom, payload.bottomTime));
      L.setText("chart-title", `${asset.label} · FROM THE LOW`);
      const last = bars[bars.length - 1];
      const when = last ? new Date(last.t * 1000).toISOString().replace("T", " ").slice(0, 16) + "Z" : "—";
      const proof = L.$("chart-proof");
      if (proof) {
        proof.replaceChildren();
        proof.appendChild(
          document.createTextNode(
            `${L.atlLine(bottom, payload.bottomTime)} · ${srcTag} · ${bars.length} daily bars · ` +
              `last ${L.fmtPrice(last?.c)} @ ${when} · Dex spot ${L.fmtPrice(quote.priceUsd)} · `
          )
        );
        const safe = L.safeHttps(quote.url || asset.dexUrl);
        if (safe) {
          const a = document.createElement("a");
          a.href = safe;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = "verify on DexScreener";
          proof.appendChild(a);
        } else {
          proof.appendChild(document.createTextNode("verify on DexScreener"));
        }
      }
      const host = L.$("chart-host");
      if (host) {
        const proofText = (proof?.textContent || "").replace(/\s+/g, " ").trim();
        host.setAttribute(
          "aria-label",
          `${asset.label} from-the-bottom performance chart` +
            (proofText ? ` · ${proofText}` : "")
        );
      }
    }

    // HARD: bar 0 = 0% (the daily low). Later bars = % above that low. Never start mid/high.
    const pctBars =
      bottom > 0
        ? bars.map((p, i) => ({
            time: p.t,
            value: i === 0 ? 0 : ((p.c / bottom) - 1) * 100,
          }))
        : [];
    const maxPct = pctBars.length ? Math.max(...pctBars.map((p) => p.value)) : 0;
    if (bars.length < 2 || !(bottom > 0) || !pctBars.length) {
      L.stopReveal();
      L.lastRevealSig = "";
      L.candleSeries.setData([]);
      L.areaSeries.setData([]);
      L.setText("chart-title", `${asset.label} · WAITING ON CANDLES`);
      return;
    }

    const scaleMax = Math.max(1, maxPct);
    const sig = `${asset.label}|${bars[0].t}|${bars[bars.length - 1].t}|${bars.length}`;
    const sameWindow = sig === L.lastRevealSig;

    // Quote ticks / enrich must not restart the wipe or re-pin mid-draw (that's the stutter).
    if (sameWindow && L.revealActive) {
      writeChartChrome();
      return;
    }

    L.setAssetTheme(asset.theme);
    const c = L.brandChartColors(asset.theme);
    if (typeof L.areaSeries.setMarkers === "function") L.areaSeries.setMarkers([]);
    if (typeof L.candleSeries.setMarkers === "function") L.candleSeries.setMarkers([]);

    L.candleSeries.applyOptions({ visible: false });
    L.areaSeries.applyOptions({
      visible: true,
      lineColor: c.lineColor,
      topColor: c.topColor,
      bottomColor: c.bottomColor,
      crosshairMarkerBorderColor: c.marker,
      priceLineColor: c.lineColor,
      priceFormat: L.PCT_PRICE_FORMAT,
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
    L.areaSeries.setData(pctBars);
    L.pinSeriesToEdges(pctBars.length);

    if (!sameWindow) {
      L.lastRevealSig = sig;
      L.revealLineLeftToRight(pctBars.length);
    } else {
      L.areaSeries.applyOptions({ lastValueVisible: true, priceLineVisible: true });
    }

    writeChartChrome();
  }

})();
