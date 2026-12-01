const SHEET = "1cye_PUjUmvki5-V7wlj7Z66XpYA6RaBdFjyHIxZlrhY";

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

function siteName(raw) {
  const key = String(raw || "").trim().toLowerCase();
  if (key === "chart" || key === "from the bottom") return "chart";
  return "guide";
}

function visitRows(table) {
  const days = new Map();
  for (const row of table?.rows || []) {
    const date = cellText(row.c?.[0]).slice(0, 10);
    const second = cellText(row.c?.[1]);
    const third = cellText(row.c?.[2]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const hasSite = /guide|chart|from the bottom/i.test(second) || /guide|chart/i.test(third);
    const site = hasSite && !/^\d/.test(second) ? siteName(second) : "guide";
    const visits = Number(hasSite && !/^\d/.test(second) ? third : second);
    if (!Number.isFinite(visits)) continue;
    const cur = days.get(date) || { date, chart: 0, guide: 0 };
    cur[site] += visits;
    days.set(date, cur);
  }
  return [...days.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
}

function paint(rows) {
  const total = document.getElementById("total");
  const days = document.getElementById("days");
  const chart = rows.reduce((n, row) => n + row.chart, 0);
  const guide = rows.reduce((n, row) => n + row.guide, 0);
  total.textContent = rows.length
    ? "This chart " + chart + " · the guide " + guide
    : "No visits yet.";
  days.replaceChildren(
    ...rows.map((row) => {
      const card = document.createElement("article");
      card.className = "day";
      const when = document.createElement("b");
      when.textContent = row.date;
      const split = document.createElement("span");
      split.textContent = "this chart " + row.chart + " · the guide " + row.guide;
      card.append(when, split);
      return card;
    })
  );
}

async function loadCounts() {
  const url =
    "https://docs.google.com/spreadsheets/d/" +
    SHEET +
    "/gviz/tq?tqx=out:json&sheet=Sheet2&ts=" +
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
