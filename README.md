# From The Bottom

**Live HEX / PulseChain from-the-bottom dashboard.**  
Multiples from the all-time low · daily charts · share cards. No accounts. No ads.

[![Live](https://img.shields.io/badge/live-ihelpmaybe.github.io-c70024?style=flat-square)](https://ihelpmaybe.github.io/thebestchart-archive/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](./LICENSE)

> **Live:** https://ihelpmaybe.github.io/thebestchart-archive/  
> Repo folder name `thebestchart-archive` is historical — this is the living **From The Bottom** face, not a dead scrape.

---

## What you get

| | |
|---|---|
| **Core tabs** | HEX · eHEX · PLS · PLSX · INC · ProveX |
| **Meme tabs** | pDAI · pCOCK |
| **Read** | Bottom multiple, cycle progress toward 10,000×, 24h pulse |
| **Chart** | TradingView Lightweight Charts + DexScreener daily bars |
| **Share** | PNG card from live numbers (today / from bottom) |
| **Help** | In-app FAQ / screen guide / data honesty |
| **Tip jar** | Signed [`donate.json`](https://ihelpmaybe.github.io/donate.json) → bunker `0x64fB…F64d` |
| **Surveys** | Bonded door → [ihelpmaybe surveys](https://ihelpmaybe.github.io/surveys/) |

Token art: HEX 3D mark on **HEX** and **eHEX** only. Other tabs show no coin so the HEX logo is never reused as a stand-in.

---

## Privacy

- No accounts, wallets, or pixels that identify you
- Public **GETs** only: DexScreener · signed hub `donate.json`
- `credentials: omit` · `referrerPolicy: no-referrer`
- LocalStorage: last-seen `donate.json` date (anti-replay) only
- Optional **anonymous** visit counter (one hit per browser session, no names) via hub pixel → **dedicated visits spreadsheet only** (never the HEX TV Guide channel sheet). Local [Analytics](./analytics.html) + hub `/analytics/` — not ad tech

---

## Run locally

```bash
git clone https://github.com/ihelpmaybe/thebestchart-archive.git
cd thebestchart-archive
npx --yes serve .
```

Open the printed URL. Static files — no build step.

---

## Stack

- Plain HTML / CSS / JS
- [Lightweight Charts](https://www.tradingview.com/lightweight-charts/) (vendored)
- DexScreener public market data
- Tip resolve: same signed `donate.json` protocol as the rest of the ihelpmaybe hub

---

## Status

**Done.** Live Pages · tip jar · surveys door · share cards.  
Polish later is optional; the face is shipped.

Hub: [ihelpmaybe.github.io](https://ihelpmaybe.github.io/)
