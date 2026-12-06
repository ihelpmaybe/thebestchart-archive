# Security

## What this product is

From The Bottom is a **read-only** static chart on GitHub Pages. It loads public DexScreener quotes and same-origin daily candle JSON. There is **no wallet connect, no signing, and no seed prompt** in this repo.

## Trust boundaries

- First-party HTML/CSS/JS under this repo.
- Vendored TradingView Lightweight Charts (pinned in-tree).
- Hub scripts from `https://ihelpmaybe.github.io/` (footer, optional visit pixel).
- Public DexScreener GETs for live spot.
- Tip jar resolves through the shared hub footer + signed `donate.json` — not a local tip engine.

## Do not put in this repo

- Seed phrases, private keys, API tokens, or `.env` secrets.
- Unsigned tip destination overrides.

## Reporting

Open a private security advisory on this GitHub repository, or contact the maintainer listed on the org profile.
