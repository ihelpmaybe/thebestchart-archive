# From The Bottom

**Live HEX / PulseChain from-the-bottom dashboard.**  
Multiples from the all-time low · daily charts · share cards. No accounts. No ads. **Not financial advice.**

[![Live](https://img.shields.io/badge/live-ihelpmaybe.github.io-c70024?style=flat-square)](https://ihelpmaybe.github.io/thebestchart-archive/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](./LICENSE)

> **Live:** https://ihelpmaybe.github.io/thebestchart-archive/  
> Repo folder name `thebestchart-archive` is historical — the public brand is **From The Bottom**.

---

## What you get

| | |
|---|---|
| **Markets** | CORE overview with sparklines (HEX · eHEX · PLS · PLSX · INC · PRVX · pDAI · pCOCK); tap a card for the deep chart |
| **Asset tabs** | HEX · eHEX · PLS · PLSX · INC · ProveX · pDAI · pCOCK |
| **Read** | Bottom multiple, cycle progress toward 10,000×, 24h pulse |
| **Chart** | TradingView Lightweight Charts + DexScreener daily bars (shipped JSON) |
| **Share** | PNG card from live numbers (today / from bottom) |
| **Tip jar** | Shared hub footer → signed [`donate.json`](https://ihelpmaybe.github.io/donate.json) |
| **Surveys** | Hub footer door → [ihelpmaybe surveys](https://ihelpmaybe.github.io/surveys/) |

Token art: HEX 3D mark on **HEX** and **eHEX**. CORE peers (PLS · PLSX · INC · PRVX · pDAI · pCOCK) use their own marks — HEX art is never reused as a stand-in.

---

## How the data works

- **Live spot** — browser GETs public DexScreener pair quotes.
- **Daily bars** — same-origin files under `data/dex-daily/*.json` (browser cannot call the Dex chart feed — no CORS). Maintainers refresh with `python tools/fetch-dex-daily.py`. History is merged forever (Dex usually returns ~3y per pull; older lows already saved are kept). A Raspberry Pi USB job also snapshots these files nightly.
- **No wallet** — the page never connects a wallet or asks for a seed.

---

## Privacy

- No accounts or identifying ad pixels
- Public GETs only: DexScreener · signed hub `donate.json`
- `credentials: omit` · `referrerPolicy: no-referrer`
- **localStorage:** last-seen `donate.json` date (anti-replay) and a short candle cache so a Dex delay can show the last good series
- Optional **anonymous** visit counter (one hit per browser session) via hub pixel → **dedicated visits spreadsheet only** (never the HEX TV Guide channel sheet). Operator desk only — not a public analytics page.

---

## Run locally

```bash
git clone https://github.com/ihelpmaybe/thebestchart-archive.git
cd thebestchart-archive
npx --yes serve .
```

Open the printed URL. Static files — no build step.

Maintainers: see [CONTRIBUTING.md](./CONTRIBUTING.md) · [SECURITY.md](./SECURITY.md) · [teach/COURSE.md](./teach/COURSE.md).

---

## Stack

- Plain HTML / CSS / JS
- [Lightweight Charts](https://www.tradingview.com/lightweight-charts/) (vendored)
- DexScreener public market data
- Tip resolve: same signed `donate.json` protocol as the rest of the ihelpmaybe hub

Hub: [ihelpmaybe.github.io](https://ihelpmaybe.github.io/)
