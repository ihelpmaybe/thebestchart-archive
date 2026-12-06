/** One-shot runtime smoke: load FTB modules + refresh HEX against live hosts. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://ihelpmaybe.github.io/thebestchart-archive/";

const els = new Map();
function el(id) {
  if (!els.has(id)) {
    const node = {
      id,
      textContent: "",
      innerHTML: "",
      hidden: false,
      style: {},
      dataset: {},
      classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
      setAttribute() {},
      getAttribute() { return null; },
      querySelectorAll() { return []; },
      querySelector() { return null; },
      appendChild(child) { return child || null; },
      replaceChildren(...kids) {
        this.textContent = kids
          .map((k) => {
            if (k == null) return "";
            if (typeof k === "string" || typeof k === "number") return String(k);
            return k.textContent || "";
          })
          .join("");
      },
      addEventListener() {},
      closest() { return null; },
      removeAttribute() {},
      showModal() {},
      close() {},
      open: false,
      src: "",
      width: 800,
      height: 400,
      clientWidth: 800,
      clientHeight: 400,
      getBoundingClientRect() {
        return { width: 800, height: 400, top: 0, left: 0, right: 800, bottom: 400 };
      },
    };
    els.set(id, node);
  }
  return els.get(id);
}

const seriesApi = {
  setData() {},
  applyOptions() {},
  setMarkers() {},
  priceScale() {
    return { applyOptions() {} };
  },
};

const chartApi = {
  addCandlestickSeries() { return seriesApi; },
  addAreaSeries() { return seriesApi; },
  addSeries() { return seriesApi; },
  timeScale() {
    return {
      width() { return 800; },
      height() { return 400; },
      fitContent() {},
      applyOptions() {},
      setVisibleLogicalRange() {},
      subscribeVisibleLogicalRangeChange() {},
    };
  },
  applyOptions() {},
  resize() {},
  remove() {},
};

const sandbox = {
  console,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  fetch,
  AbortController,
  URL,
  URLSearchParams,
  Number,
  Math,
  JSON,
  Date,
  Map,
  Set,
  Promise,
  Error,
  Array,
  Object,
  String,
  Boolean,
  Image: class {
    set src(_v) {
      queueMicrotask(() => this.onload && this.onload());
    }
  },
  document: {
    readyState: "complete",
    getElementById: (id) => el(id),
    querySelectorAll: () => [],
    querySelector: () => null,
    createElement: (tag) => {
      const n = el(`el-${tag}-${Math.random().toString(36).slice(2, 7)}`);
      n.tagName = String(tag).toUpperCase();
      return n;
    },
    createTextNode: (text) => ({ textContent: String(text ?? ""), nodeType: 3 }),
    addEventListener() {},
    body: {
      dataset: {},
      classList: { add() {}, remove() {}, toggle() {} },
    },
    documentElement: {
      dataset: {},
      style: { setProperty() {} },
      classList: { add() {}, remove() {}, toggle() {} },
    },
    title: "",
  },
  location: {
    hash: "",
    pathname: "/thebestchart-archive/",
    search: "",
    href: BASE,
  },
  history: { replaceState() {} },
  localStorage: {
    length: 0,
    key() { return null; },
    getItem() { return null; },
    setItem() {},
    removeItem() {},
  },
  LightweightCharts: {
    createChart() { return chartApi; },
    CandlestickSeries: {},
    AreaSeries: {},
  },
  ResizeObserver: class {
    observe() {}
    disconnect() {}
  },
};

sandbox.window = sandbox;
sandbox.window.addEventListener = () => {};
sandbox.window.removeEventListener = () => {};
sandbox.window.requestAnimationFrame = (fn) => setTimeout(fn, 0);
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
// Don't auto-boot during script load — smoke calls refresh directly.
sandbox.document.readyState = "loading";

const ctx = vm.createContext(sandbox);
const files = [
  "js/assets.js",
  "js/live-format.js",
  "js/live-reveal.js",
  "js/live-fetch.js",
  "js/live-candles.js",
  "js/live-chart.js",
  "js/live-app.js",
  "js/live-share.js",
  "js/live.js",
];

for (const f of files) {
  const code = fs.readFileSync(path.join(ROOT, f), "utf8");
  try {
    vm.runInContext(code, ctx, { filename: f });
    console.log("load ok", f);
  } catch (e) {
    console.error("load FAIL", f, e);
    process.exit(1);
  }
}

// Point relative fetches at Pages
const realFetch = fetch;
sandbox.fetch = (url, opts) => {
  const u = String(url);
  if (u.startsWith("data/") || u.startsWith("./data/")) {
    return realFetch(new URL(u.replace(/^\.\//, ""), BASE), opts);
  }
  return realFetch(u, opts);
};

await new Promise((r) => setTimeout(r, 50));
try {
  await sandbox.FTB_LIVE.refresh("HEX");
  await new Promise((r) => setTimeout(r, 2500));
} catch (e) {
  console.error("refresh threw", e);
}

const price = el("top-price").textContent;
const mult = el("bottom-multiple").textContent;
const status = el("status").textContent || el("status").innerHTML;
const title = el("chart-title").textContent;
console.log(JSON.stringify({ price, mult, status, title, cacheKeys: [...sandbox.FTB_LIVE.cache.keys()] }, null, 2));
if (!price || price === "—") {
  console.error("BROKEN: top-price still blank");
  process.exit(2);
}
console.log("SMOKE OK");
