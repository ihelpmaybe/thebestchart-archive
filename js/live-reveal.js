/** Chart plot-pane reveal wipe. */
(() => {
  "use strict";

  const L = window.FTB_LIVE;
  if (!L) throw new Error("FTB_LIVE missing — load js/live-format.js first");
  L.plotPaneEl = function plotPaneEl() {
    const host = L.$("chart-host");
    if (!host) return null;
    const cells = host.querySelectorAll(".tv-lightweight-charts table tr:first-child > td");
    // [left % scale | plot pane]
    if (cells.length >= 2) return /** @type {HTMLElement} */ (cells[1]);
    return /** @type {HTMLElement | null} */ (cells[0] || null);
  }

  L.clearRevealClip = function clearRevealClip() {
    if (L.revealPane) {
      L.revealPane.style.transition = "";
      L.revealPane.style.clipPath = "";
      L.revealPane = null;
    }
  }

  L.stopReveal = function stopReveal() {
    L.revealGen += 1;
    L.revealActive = false;
    if (L.revealTimer) {
      window.clearTimeout(L.revealTimer);
      L.revealTimer = 0;
    }
    L.clearRevealClip();
  }

  /** First bar flush left, last bar flush right — once per paint, not in a pin storm. */
  L.pinSeriesToEdges = function pinSeriesToEdges(barCount) {
    if (!L.chart || !(barCount > 0)) return;
    L.lastPinBars = barCount;
    const ts = L.chart.timeScale();
    const w = Math.max(1, ts.width() || L.$("chart-host")?.clientWidth || 1);
    const span = Math.max(1, barCount - 1);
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
  L.revealLineLeftToRight = function revealLineLeftToRight(barCount) {
    L.stopReveal();
    const gen = L.revealGen;
    const pane = L.plotPaneEl();
    const reduceMotion =
      typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!pane || !L.areaSeries || reduceMotion) {
      L.areaSeries?.applyOptions({ lastValueVisible: true, priceLineVisible: true });
      return;
    }

    L.revealActive = true;
    L.revealPane = pane;
    L.areaSeries.applyOptions({ lastValueVisible: false, priceLineVisible: false });

    pane.style.transition = "none";
    pane.style.clipPath = "inset(0 100% 0 0)";
    void pane.offsetWidth;

    requestAnimationFrame(() => {
      if (gen !== L.revealGen) return;
      pane.style.transition = `clip-path ${L.REVEAL_MS}ms linear`;
      pane.style.clipPath = "inset(0 0% 0 0)";
    });

    L.revealTimer = window.setTimeout(() => {
      if (gen !== L.revealGen) return;
      L.revealTimer = 0;
      L.clearRevealClip();
      L.areaSeries.applyOptions({ lastValueVisible: true, priceLineVisible: true });
      L.revealActive = false;
    }, L.REVEAL_MS + 60);
  }

})();
