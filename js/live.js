/**
 * Live from-the-bottom chart — DexScreener quotes + DexScreener daily candles.
 * Public market GETs only. No wallets. Optional anonymous visit pixel via visitors.js.
 */
(() => {
  "use strict";

  const L = window.FTB_LIVE;
  if (!L) throw new Error("FTB_LIVE missing — load js/live-format.js first");
  L.wire = function wire() {
    const tabs = [...document.querySelectorAll('[role="tab"][data-asset]')];
    const activateTab = (btn) => {
      const key = btn?.getAttribute("data-asset");
      if (key) L.refresh(key);
      btn?.focus();
    };
    tabs.forEach((btn, index) => {
      btn.setAttribute("aria-controls", "panel-main");
      btn.id = btn.id || `tab-${btn.getAttribute("data-asset") || index}`;
      btn.tabIndex = btn.getAttribute("aria-selected") === "true" ? 0 : -1;
      btn.addEventListener("click", () => activateTab(btn));
      btn.addEventListener("keydown", (e) => {
        if (!tabs.length) return;
        const i = tabs.indexOf(btn);
        let next = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % tabs.length;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activateTab(btn);
          return;
        } else return;
        e.preventDefault();
        activateTab(tabs[next]);
      });
    });
    L.$("mode-markets")?.addEventListener("click", () => L.setViewMode("markets"));
    L.$("mode-chart")?.addEventListener("click", () => {
      L.setViewMode("chart", { skipRefresh: true });
      L.refresh(L.current || "HEX");
    });
    L.wireMarketsRange?.();
    window.addEventListener("hashchange", () => {
      if (L.isMarketsHash()) {
        if (L.viewMode !== "markets") L.setViewMode("markets");
        return;
      }
      const key = L.readAssetFromUrl();
      if (key && (key !== L.current || L.viewMode === "markets")) L.refresh(key);
    });
    L.$("quick-share")?.addEventListener("click", () => L.openShare("today"));
    const openHelp = () => L.$("help-dialog")?.showModal();
    L.$("open-help")?.addEventListener("click", openHelp);
    L.$("foot-help")?.addEventListener("click", openHelp);
    L.$("close-help")?.addEventListener("click", () => L.$("help-dialog")?.close());
    L.$("help-dialog")?.addEventListener("click", (e) => {
      if (e.target === L.$("help-dialog")) L.$("help-dialog").close();
    });
    L.$("share-today")?.addEventListener("click", () => {
      L.shareMode = "today";
      L.syncShareModeButtons();
      L.renderShareCard(L.current, L.shareMode);
    });
    L.$("share-bottom")?.addEventListener("click", () => {
      L.shareMode = "bottom";
      L.syncShareModeButtons();
      L.renderShareCard(L.current, L.shareMode);
    });
    L.$("share-download")?.addEventListener("click", L.downloadShare);
    L.$("share-copy")?.addEventListener("click", () => {
      L.copyShare().catch(() => L.downloadShare());
    });
    L.$("close-share")?.addEventListener("click", () => L.$("share-dialog")?.close());
    L.$("share-dialog")?.addEventListener("click", (e) => {
      if (e.target === L.$("share-dialog")) L.$("share-dialog").close();
    });
  }

  L.boot = function boot() {
    L.scrubStaleCandleCache();
    // Wait for deferred Lightweight Charts if needed
    let tries = 0;
    const start = () => {
      if (!window.LightweightCharts && tries++ < 40) {
        window.setTimeout(start, 50);
        return;
      }
      try {
        L.ensureChart();
      } catch (err) {
        console.error("[live] chart init", err);
        L.setStatus("Chart init failed — retrying quotes", "error");
      }
      L.wire();
      L.ensureMarketsGrid();
      if (L.isMarketsHash()) {
        L.setViewMode("markets");
      } else {
        L.setViewMode("chart", { skipRefresh: true });
        L.refresh(L.readAssetFromUrl() || "HEX");
      }
      L.timer = window.setInterval(() => {
        if (L.viewMode === "markets") L.refreshMarkets();
        else L.refresh(L.current);
      }, L.REFRESH_MS);
    };
    start();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", L.boot);
  else L.boot();

  window.TBCLive = {
    refresh: L.refresh,
    ASSETS: L.ASSETS,
    openShare: L.openShare,
    renderShareCard: L.renderShareCard,
  };
})();
