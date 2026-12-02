/**
 * Chart-local analytics page.
 * Reads the dedicated visits sheet only (IHMB_VISITS) — never the TV Guide spreadsheet.
 */
function cellText(cell) {
  if (!cell || cell.v == null || cell.v === "") return "";
  const raw = String(cell.v);
  const date = raw.match(/^Date\((\d+),(\d+),(\d+)/);
  if (date) {
    const month = String(Number(date[2]) + 1).padStart(2, "0");
    const day = String(date[3]).padStart(2, "0");
    return date[1] + "-" + month + "-" + day;
  }
  return cell.f || raw;
}

function siteKey(raw) {
  const key = String(raw || "")
    .trim()
    .toLowerCase();
  if (key === "from the bottom" || key === "ftb" || key === "chart") return "chart";
  return key.replace(/[^a-z0-9_-]+/g, "-").slice(0, 32);
}

function visitRows(table) {
  const days = new Map();
  for (const row of table?.rows || []) {
    const date = cellText(row.c?.[0]).slice(0, 10);
    const second = cellText(row.c?.[1]);
    const third = cellText(row.c?.[2]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const hasSite = !/^\d/.test(second) && second.length > 0;
    const site = hasSite ? siteKey(second) : "";
    const visits = Number(hasSite ? third : second);
    if (!Number.isFinite(visits) || site !== "chart") continue;
    days.set(date, (days.get(date) || 0) + visits);
  }
  return [...days.entries()]
    .map(([date, visits]) => ({ date, visits }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

function paint(rows) {
  const total = document.getElementById("total");
  const days = document.getElementById("days");
  const sum = rows.reduce((n, row) => n + row.visits, 0);
  total.textContent = rows.length
    ? (sum === 1 ? "1 visit" : sum + " visits") +
      " · all faces → https://ihelpmaybe.github.io/analytics/"
    : "No visits yet (dedicated visits sheet empty or not configured).";
  days.replaceChildren(
    ...rows.map((row) => {
      const card = document.createElement("article");
      card.className = "day";
      const when = document.createElement("b");
      when.textContent = row.date;
      const split = document.createElement("span");
      split.textContent = String(row.visits);
      card.append(when, split);
      return card;
    }),
  );
}

async function loadCounts() {
  await new Promise((resolve, reject) => {
    if (window.IHMB_VISITS) return resolve();
    const s = document.createElement("script");
    s.src = "https://ihelpmaybe.github.io/js/visits-config.js";
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });

  const cfg = window.IHMB_VISITS || {};
  const sheetId = String(cfg.sheetId || "").trim();
  const tab = String(cfg.tab || "Sheet1").trim() || "Sheet1";
  if (!sheetId) {
    document.getElementById("total").textContent =
      "Dedicated visits sheet not configured yet — not using the TV Guide spreadsheet.";
    return;
  }

  const url =
    "https://docs.google.com/spreadsheets/d/" +
    sheetId +
    "/gviz/tq?tqx=out:json&sheet=" +
    encodeURIComponent(tab) +
    "&ts=" +
    Date.now();
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("sheet");
  const text = await res.text();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  const json = JSON.parse(text.slice(start, end + 1));
  paint(visitRows(json.table));
}

loadCounts().catch(() => {
  document.getElementById("total").textContent = "Couldn't read the counts.";
});
