/** Fetch helpers + DexScreener quote. */
(() => {
  "use strict";

  const L = window.FTB_LIVE;
  if (!L) throw new Error("FTB_LIVE missing — load js/live-format.js first");
  L.fetchJson = async function fetchJson(url, { tries = 2, timeoutMs = 8000 } = {}) {
    let lastErr;
    for (let i = 0; i < tries; i++) {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          cache: "no-store",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: ctrl.signal,
        });
        if (res.status === 402 || res.status === 403) {
          throw new Error(res.status + " unavailable");
        }
        if (res.status === 429 || res.status === 503) {
          lastErr = new Error(res.status + " rate limit");
          await L.sleep(500 + i * 600);
          continue;
        }
        if (!res.ok) throw new Error(res.status + " " + url);
        return await res.json();
      } catch (err) {
        lastErr = err;
        if (i < tries - 1) await L.sleep(250 + i * 400);
      } finally {
        window.clearTimeout(timer);
      }
    }
    throw lastErr || new Error("fetch failed");
  }

  L.loadQuote = async function loadQuote(asset) {
    const data = await L.fetchJson(
      `https://api.dexscreener.com/latest/dex/pairs/${asset.chain}/${asset.pool}`,
      { tries: 2, timeoutMs: 6000 }
    );
    const pair = data.pair || (data.pairs && data.pairs[0]);
    if (!pair) throw new Error("no pair for " + asset.symbol);
    const pc = pair.priceChange || {};
    return {
      priceUsd: Number(pair.priceUsd),
      change5m: Number(pc.m5),
      change1h: Number(pc.h1),
      change6h: Number(pc.h6),
      change24h: Number(pc.h24),
      url: pair.url || asset.dexUrl,
      pairAddress: pair.pairAddress || asset.pool,
      quoteTokenAddress: pair.quoteToken?.address || "",
      baseTokenAddress: pair.baseToken?.address || "",
      ammId: asset.ammId || "uniswap",
      source: "dexscreener",
    };
  }
})();
