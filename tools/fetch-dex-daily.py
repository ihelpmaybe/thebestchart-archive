"""Fetch DexScreener daily USD bars into same-origin JSON for the static page.

feed.dexscreener.com has no CORS, so the browser cannot call it.
This script is the candle hose; the live page reads the dumped files + live Dex spot.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
sys.path.insert(0, str(TOOLS))

from dex_daily_probe import build, fetch, parse_bars  # noqa: E402

OUT = ROOT / "data" / "dex-daily"
# Keep every bar we have ever merged. Dex usually only returns ~3y per pull;
# the merge still grows forever so a deep low never gets trimmed out.
KEEP_SECONDS = 50 * 365 * 86400

ASSETS = [
    ("HEX", "0x19BB45a7270177e303DEe6eAA6F5Ad700812bA98", "0xA1077a294dDE1B09bB078844df40758a5D0f9a27"),
    ("eHEX", "0xF0eA3efE42C11c8819948Ec2D3179F4084863D3F", "0xA1077a294dDE1B09bB078844df40758a5D0f9a27"),
    ("PLS", "0xE56043671df55dE5CDf8459710433C10324DE0aE", "0xefD766cCb38EaF1dfd701853BFCe31359239F305"),
    ("PLSX", "0x1b45b9148791d3a104184Cd5DFE5CE57193a3ee9", "0xA1077a294dDE1B09bB078844df40758a5D0f9a27"),
    ("INC", "0xf808Bb6265e9Ca27002c0A04562Bf50d4FE37EAA", "0xA1077a294dDE1B09bB078844df40758a5D0f9a27"),
    ("pDAI", "0x25687D10560849173d3BcCE0F67eC930517f35D4", "0x95B303987A60C71504D99Aa1b13B4DA07b0790ab"),
    ("pCOCK", "0x03250E1f707E9Fb1CD41B8C2696c0e8eab5B42De", "0xA1077a294dDE1B09bB078844df40758a5D0f9a27"),
    ("ProveX", "0x7f681a5aD615238357bA148C281E2EAEfd2dE55A", "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07"),
]


def load_days(path: Path) -> list[dict]:
    if not path.exists():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return []
    raw = data.get("days") if isinstance(data, dict) else None
    if not isinstance(raw, list):
        return []
    out = []
    for d in raw:
        try:
            bar = {
                "t": int(d["t"]),
                "o": float(d["o"]),
                "h": float(d["h"]),
                "l": float(d["l"]),
                "c": float(d["c"]),
            }
        except Exception:
            continue
        if bar["t"] <= 0 or min(bar["o"], bar["h"], bar["l"], bar["c"]) <= 0:
            continue
        out.append(bar)
    return out


def merge_days(old: list[dict], new: list[dict]) -> list[dict]:
    by = {d["t"]: d for d in old}
    for d in new:
        by[d["t"]] = d
    days = [by[t] for t in sorted(by)]
    if not days:
        return days
    cutoff = days[-1]["t"] - KEEP_SECONDS
    return [d for d in days if d["t"] >= cutoff]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, pair, quote in ASSETS:
        msg = build(
            "pulsechain",
            "uniswap",
            pair,
            quote,
            resolution=15,
            bar_type=1,
            count_back=1000,
            usd_only=1,
            circulating=None,
        )
        data = fetch(msg)
        bars = parse_bars(data)
        if not bars:
            raise SystemExit(f"{name}: no Dex bars")
        fresh = [{k: b[k] for k in ("t", "o", "h", "l", "c")} for b in bars]
        path = OUT / f"{name}.json"
        days = merge_days(load_days(path), fresh)
        low = min(days, key=lambda d: d["l"])
        payload = {
            "source": "dexscreener",
            "pair": pair,
            "quote": quote,
            "days": days,
        }
        path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
        span = (days[-1]["t"] - days[0]["t"]) / 86400
        print(
            f"{name} bars={len(days)} span={span:.0f}d "
            f"low={low['l']} last={days[-1]['c']} -> {path.name}"
        )


if __name__ == "__main__":
    main()
