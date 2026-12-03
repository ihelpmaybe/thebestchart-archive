/** Share card canvas + dialogs. */
(() => {
  "use strict";

  const L = window.FTB_LIVE;
  if (!L) throw new Error("FTB_LIVE missing — load js/live-format.js first");
  L.loadImage = function loadImage(src) {
    if (L.imgCache.has(src)) return Promise.resolve(L.imgCache.get(src));
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        L.imgCache.set(src, img);
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  L.themeColors = function themeColors(theme) {
    if (theme === "pls") {
      return {
        g0: "#14022e",
        g1: "#6b1aff",
        g2: "#2ec8ff",
        accent: "#9ef0ff",
        up: "#2ec8ff",
        down: "#2ec8ff",
        glass: "rgba(30, 10, 80, 0.5)",
      };
    }
    if (theme === "ehex") {
      return {
        g0: "#1a0533",
        g1: "#4a148c",
        g2: "#7b2cff",
        accent: "#e0b3ff",
        up: "#c77dff",
        down: "#c77dff",
        glass: "rgba(40, 10, 80, 0.5)",
      };
    }
    if (theme === "provex") {
      return {
        g0: "#1a0800",
        g1: "#c45a10",
        g2: "#ff8c32",
        accent: "#ffd0a0",
        up: "#ff8c32",
        down: "#ff8c32",
        glass: "rgba(40, 16, 4, 0.5)",
      };
    }
    if (theme === "inc") {
      return {
        g0: "#031a0c",
        g1: "#0a8a4a",
        g2: "#3dff9a",
        accent: "#9effc8",
        up: "#3dff9a",
        down: "#3dff9a",
        glass: "rgba(4, 40, 20, 0.5)",
      };
    }
    if (theme === "plsx") {
      return {
        g0: "#021412",
        g1: "#0a8a78",
        g2: "#00e5c0",
        accent: "#9fffed",
        up: "#00e5c0",
        down: "#00e5c0",
        glass: "rgba(4, 28, 26, 0.55)",
      };
    }
    if (theme === "pdai") {
      return {
        g0: "#2a1608",
        g1: "#6b3e14",
        g2: "#ffe14a",
        accent: "#fff6a8",
        up: "#ffe14a",
        down: "#ffe14a",
        glass: "rgba(42, 24, 10, 0.55)",
      };
    }
    if (theme === "pcock") {
      return {
        g0: "#0a0c12",
        g1: "#4a5568",
        g2: "#e8eef8",
        accent: "#ffffff",
        up: "#e8eef8",
        down: "#e8eef8",
        glass: "rgba(20, 24, 32, 0.55)",
      };
    }
    if (theme === "meme") {
      return {
        g0: "#031820",
        g1: "#0a6a78",
        g2: "#2fe0c0",
        accent: "#ffe566",
        up: "#2fe0c0",
        down: "#2fe0c0",
        glass: "rgba(4, 28, 40, 0.5)",
      };
    }
    return {
      g0: "#111111",
      g1: "#ff0f6f",
      g2: "#ff00ff",
      accent: "#ffdb01",
      up: "#ff00ff",
      down: "#ff00ff",
      glass: "rgba(17, 17, 17, 0.55)",
    };
  }

  L.roundRect = function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  L.hexToRgba = function hexToRgba(hex, a) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${a})`;
  }

  L.drawAreaSpark = function drawAreaSpark(ctx, pts, x, y, w, h, color) {
    if (!pts.length) return;
    const n = pts.length;
    const xs = pts.map((_, i) => x + (i / Math.max(n - 1, 1)) * w);
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = Math.max(max - min, 1e-12);
    const pad = h * 0.08;
    const ys = pts.map((v) => y + pad + (h - pad * 2) * (1 - (v - min) / span));

    ctx.save();
    const fill = ctx.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, L.hexToRgba(color, 0.55));
    fill.addColorStop(1, L.hexToRgba(color, 0));
    ctx.beginPath();
    ctx.moveTo(xs[0], y + h);
    xs.forEach((px, i) => ctx.lineTo(px, ys[i]));
    ctx.lineTo(xs[n - 1], y + h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    xs.forEach((px, i) => (i ? ctx.lineTo(px, ys[i]) : ctx.moveTo(px, ys[i])));
    ctx.stroke();
    ctx.shadowBlur = 0;

    const lx = xs[n - 1];
    const ly = ys[n - 1];
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(lx, ly, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lx, ly, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  L.drawMiniCandles = function drawMiniCandles(ctx, bars, x, y, w, h, upColor, downColor) {
    if (!bars.length) return;
    const n = bars.length;
    const gap = 1.5;
    const cw = Math.max(2, (w - gap * (n - 1)) / n);
    let lo = Infinity;
    let hi = -Infinity;
    bars.forEach((b) => {
      lo = Math.min(lo, b.l ?? b.c);
      hi = Math.max(hi, b.h ?? b.c);
    });
    const span = Math.max(hi - lo, 1e-12);
    const yOf = (v) => y + h * (1 - (v - lo) / span);

    bars.forEach((b, i) => {
      const cx = x + i * (cw + gap) + cw / 2;
      const o = b.o ?? b.c;
      const c = b.c;
      const up = c >= o;
      const color = up ? upColor : downColor;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, yOf(b.h ?? c));
      ctx.lineTo(cx, yOf(b.l ?? c));
      ctx.stroke();
      const top = yOf(Math.max(o, c));
      const bot = yOf(Math.min(o, c));
      const bh = Math.max(2, bot - top);
      ctx.fillRect(cx - cw / 2, top, cw, bh);
    });
  }

  L.renderShareCard = async function renderShareCard(assetKey = L.current, mode = L.shareMode) {
    const canvas = L.$("share-canvas");
    const payload = L.cache.get(assetKey);
    const asset = L.ASSETS[assetKey];
    if (!canvas || !payload || !asset) return;

    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const c = L.themeColors(asset.theme);
    const quote = payload.quote;
    const fact = L.bottomFact(payload.days || []);
    const bottom = Number.isFinite(fact.price) && fact.price > 0 ? fact.price : payload.bottom;
    const multiple = quote.priceUsd / bottom;
    const perfPct = (multiple - 1) * 100;
    const today = quote.change24h;
    const value = mode === "bottom" ? perfPct : today;
    const up = Number.isFinite(value) ? value >= 0 : true;
    const tone = up ? c.up : c.down;

    // Background
    const grad = ctx.createLinearGradient(0, 0, W * 0.2, H);
    grad.addColorStop(0, c.g2);
    grad.addColorStop(0.4, c.g1);
    grad.addColorStop(1, c.g0);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Soft vignette + diagonal sheen
    const vig = ctx.createRadialGradient(W * 0.35, H * 0.25, 40, W * 0.5, H * 0.5, W * 0.75);
    vig.addColorStop(0, "rgba(255,255,255,0.08)");
    vig.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    for (let i = -6; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 100, 0);
      ctx.lineTo(i * 100 + 380, H);
      ctx.stroke();
    }
    ctx.restore();

    let logo = null;
    if (asset.logo) {
      try {
        logo = await L.loadImage(asset.logo);
      } catch (_) {
        logo = null;
      }
    }
    if (logo) {
      ctx.save();
      ctx.globalAlpha = 0.1;
      ctx.drawImage(logo, W - 300, H - 280, 320, 320);
      ctx.restore();
    }

    // Glass header bar
    ctx.fillStyle = c.glass;
    L.roundRect(ctx, 36, 28, W - 72, 96, 28);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.5;
    L.roundRect(ctx, 36, 28, W - 72, 96, 28);
    ctx.stroke();

    const titleX = logo ? 140 : 56;
    if (logo) ctx.drawImage(logo, 56, 44, 64, 64);

    ctx.fillStyle = "#fff";
    ctx.font = "800 36px Sora, Manrope, sans-serif";
    ctx.fillText(asset.label, titleX, 72);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "700 15px Manrope, sans-serif";
    ctx.fillText(asset.tagline + "  ·  " + L.SITE, titleX, 100);

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "800 18px Manrope, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(L.fmtPrice(quote.priceUsd), W - 56, 72);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "700 13px Manrope, sans-serif";
    ctx.fillText("LIVE USD", W - 56, 98);
    ctx.textAlign = "left";

    let title;
    if (mode === "bottom") title = up ? asset.shareTitleUp : asset.shareTitleDown;
    else if (mode === "today") title = up ? `${asset.label} IS UP` : `${asset.label} IS DOWN`;
    else title = up ? asset.shareTitleUp : asset.shareTitleDown;

    ctx.fillStyle = "#fff";
    ctx.font = "800 48px Sora, Manrope, sans-serif";
    ctx.fillText(title, 48, 190);

    ctx.fillStyle = tone;
    ctx.font = "800 128px Sora, Manrope, sans-serif";
    ctx.shadowColor = tone;
    ctx.shadowBlur = 28;
    ctx.fillText(L.fmtPct(value), 48, 318);
    ctx.shadowBlur = 0;

    const arrow = up ? "▲" : "▼";
    const pillText =
      mode === "today"
        ? `${arrow}  24H MOVE`
        : `${arrow}  ${L.fmtMult(multiple)} FROM BOTTOM`;
    ctx.font = "800 20px Manrope, sans-serif";
    const pw = ctx.measureText(pillText).width + 48;
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    L.roundRect(ctx, 48, 346, pw, 42, 21);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(pillText, 68, 374);

    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.font = "800 16px Manrope, sans-serif";
    ctx.fillText(L.atlLine(bottom, fact.time), 48, 412);

    // Chart panel
    const panelX = 48;
    const panelY = 428;
    const panelW = W - 96;
    const panelH = 150;
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    L.roundRect(ctx, panelX, panelY, panelW, panelH, 24);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.5;
    L.roundRect(ctx, panelX, panelY, panelW, panelH, 24);
    ctx.stroke();

    const dayBars = payload.days || [];
    const recent = dayBars.slice(-60);
    if (mode === "today" && recent.length > 4) {
      L.drawMiniCandles(ctx, recent.slice(-14), panelX + 24, panelY + 18, panelW - 48, panelH - 36, c.up, c.down);
    } else {
      const sparkSrc = (recent.length ? recent : dayBars).map((p) => p.c);
      L.drawAreaSpark(ctx, sparkSrc, panelX + 24, panelY + 18, panelW - 48, panelH - 36, tone);
    }

    // Footer brand
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    L.roundRect(ctx, 48, H - 72, 520, 40, 20);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "700 12px Manrope, sans-serif";
    ctx.fillText("SHARED VIA", 72, H - 46);
    ctx.fillStyle = "#fff";
    ctx.font = "800 16px Manrope, sans-serif";
    ctx.fillText(L.SITE.toUpperCase(), 168, H - 46);

    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "700 12px Manrope, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("DexScreener · no tracking", W - 56, H - 46);
    ctx.textAlign = "left";
  }

  L.syncShareModeButtons = function syncShareModeButtons() {
    L.$("share-today")?.setAttribute("aria-pressed", L.shareMode === "today" ? "true" : "false");
    L.$("share-bottom")?.setAttribute("aria-pressed", L.shareMode === "bottom" ? "true" : "false");
  }

  L.openShare = async function openShare(mode = "today") {
    L.shareMode = mode;
    const dialog = L.$("share-dialog");
    const canvas = L.$("share-canvas");
    if (!dialog) return;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#1a0010";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#fff";
      ctx.font = "700 36px Manrope, sans-serif";
      ctx.fillText("Rendering…", 56, 120);
    }
    L.syncShareModeButtons();
    dialog.showModal();
    if (!L.cache.get(L.current)) await L.refresh(L.current);
    if (!L.cache.get(L.current)) {
      if (canvas) {
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#1a0010";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#ff6b8a";
        ctx.font = "700 32px Manrope, sans-serif";
        ctx.fillText("No live data yet — try again", 56, 120);
      }
      return;
    }
    await L.renderShareCard(L.current, mode);
  }

  L.downloadShare = function downloadShare() {
    const canvas = L.$("share-canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `ihelpmaybe-${L.current}-${L.shareMode}.png`;
    a.click();
  }

  L.copyShare = async function copyShare() {
    const canvas = L.$("share-canvas");
    if (!canvas || !navigator.clipboard || !window.ClipboardItem) {
      L.downloadShare();
      return;
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    L.setStatus("Share card copied · nothing uploaded", "ok");
  }

})();
