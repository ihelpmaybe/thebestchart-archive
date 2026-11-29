# From The Bottom · ihelpmaybe.github.io

Live HEX / PulseChain from-the-bottom dashboard.

## Privacy
- **No analytics, pixels, accounts, or wallets collected**
- Only public GETs: DexScreener, GeckoTerminal, signed `donate.json`
- `credentials: omit` · `referrerPolicy: no-referrer`
- LocalStorage: last-seen donate.json date only (anti-replay)

## Live
- Prices: DexScreener
- Chart: TradingView Lightweight Charts + GeckoTerminal OHLCV
- Tip jar: signed donate.json → bunker `0x64fB…F64d` (footer)

## Run
```bash
npx --yes serve .
```

https://ihelpmaybe.github.io/thebestchart-archive/
