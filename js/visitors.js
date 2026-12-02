/**
 * Chart visits → dedicated hub visits sheet only (never the TV Guide spreadsheet).
 * No-ops until visits-config.js has countUrl.
 */
(() => {
  "use strict";
  if (document.querySelector('script[src*="visit-pixel.js"][data-site="chart"]')) {
    return;
  }
  const cfg = document.createElement("script");
  cfg.src = "https://ihelpmaybe.github.io/js/visits-config.js";
  cfg.onload = () => {
    const s = document.createElement("script");
    s.src = "https://ihelpmaybe.github.io/js/visit-pixel.js";
    s.defer = true;
    s.setAttribute("data-site", "chart");
    document.head.appendChild(s);
  };
  document.head.appendChild(cfg);
})();
