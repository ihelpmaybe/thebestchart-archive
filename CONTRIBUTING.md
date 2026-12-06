# Contributing

## Local run

```bash
git clone https://github.com/ihelpmaybe/thebestchart-archive.git
cd thebestchart-archive
npx --yes serve .
```

Open the printed URL. Static files — no build step.

## Refresh daily candles (maintainers)

```bash
python tools/fetch-dex-daily.py
```

That script talks to DexScreener’s chart feed (no CORS from the browser) and merges into `data/dex-daily/*.json`. Ship those JSON files with the Pages face.

## Smoke (optional)

```bash
node tools/_smoke-live.mjs
```

Loads the live modules in a DOM mock and refreshes HEX against public hosts.

## Voice

Keep public copy professional. No process slang in commits, README, or UI. Market pages stay **not financial advice**.
