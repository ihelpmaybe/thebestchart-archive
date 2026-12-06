"""Fetch DexScreener daily USD price bars with correct enums."""
from __future__ import annotations

import base64
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

UA = {
    "User-Agent": "Mozilla/5.0",
    "Origin": "https://dexscreener.com",
    "Referer": "https://dexscreener.com/",
}

# From dex_feed enums in pages_catch-all:
# BarType: UNSPECIFIED=0, PRICE=1, MARKET_CAP=2
# Resolution includes D1=15 (see ar.D1)


def encode_varint(n: int) -> bytes:
    out = bytearray()
    while n > 0x7F:
        out.append((n & 0x7F) | 0x80)
        n >>= 7
    out.append(n & 0x7F)
    return bytes(out)


def key(field: int, wire: int) -> bytes:
    return encode_varint((field << 3) | wire)


def enc_str(field: int, s: str) -> bytes:
    b = s.encode()
    return key(field, 2) + encode_varint(len(b)) + b


def enc_var(field: int, n: int) -> bytes:
    return key(field, 0) + encode_varint(n)


def enc_bytes(field: int, b: bytes) -> bytes:
    return key(field, 2) + encode_varint(len(b)) + b


def enc_ts(field: int, seconds: int) -> bytes:
    return enc_bytes(field, enc_var(1, seconds))


def build(
    chain,
    amm,
    pair,
    quote,
    *,
    invert=0,
    resolution=15,
    bar_type=1,
    count_back=500,
    usd_only=1,
    circulating=None,
    before_ts=None,
    after_ts=None,
):
    parts = [
        enc_str(1, chain),
        enc_str(2, amm),
        enc_str(3, pair),
        enc_str(4, quote),
        enc_var(5, invert),
        enc_var(6, resolution),
        enc_var(7, bar_type),
    ]
    # field numbers guessed from live + getBars shape; refine by results
    if before_ts is not None:
        parts.append(enc_ts(11, before_ts))  # beforeTimestamp seen as f11 in live
    if after_ts is not None:
        parts.append(enc_ts(9, after_ts))
    parts.append(enc_var(12, count_back))
    parts.append(enc_var(13, usd_only))
    if circulating is not None:
        parts.append(enc_bytes(14, enc_str(1, str(circulating))))
    return b"".join(parts)


def fetch(msg: bytes) -> bytes:
    b64 = base64.b64encode(msg).decode()
    url = (
        "https://feed.dexscreener.com/feed/rpc/dex_feed.PublicService/GetBars"
        f"?connect=v1&base64=1&encoding=proto&message={urllib.parse.quote(b64)}"
    )
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def read_varint(buf, pos):
    val = 0
    shift = 0
    while pos < len(buf):
        b = buf[pos]
        pos += 1
        val |= (b & 0x7F) << shift
        if not (b & 0x80):
            return val, pos
        shift += 7
    raise ValueError("trunc")


def parse_msg(buf: bytes):
    fields = []
    pos = 0
    while pos < len(buf):
        try:
            k, pos2 = read_varint(buf, pos)
        except Exception:
            break
        f, w = k >> 3, k & 7
        pos = pos2
        try:
            if w == 0:
                v, pos = read_varint(buf, pos)
                fields.append((f, w, v))
            elif w == 2:
                ln, pos = read_varint(buf, pos)
                if pos + ln > len(buf):
                    break
                payload = buf[pos : pos + ln]
                pos += ln
                fields.append((f, w, payload))
            elif w == 1:
                pos += 8
            elif w == 5:
                pos += 4
            else:
                break
        except Exception:
            break
    return fields


def field_str(payload: bytes) -> str | None:
    try:
        s = payload.decode()
        if re.fullmatch(r"\d+(\.\d+)?", s):
            return s
    except Exception:
        pass
    for f, w, v in parse_msg(payload):
        if w == 2 and isinstance(v, bytes):
            try:
                s = v.decode()
                if re.fullmatch(r"\d+(\.\d+)?", s):
                    return s
            except Exception:
                pass
    return None


def field_ts(payload: bytes) -> int | None:
    for f, w, v in parse_msg(payload):
        if w == 0 and 1_500_000_000 <= v <= 2_200_000_000:
            return v
        if w == 2 and isinstance(v, bytes):
            t = field_ts(v)
            if t:
                return t
    return None


def parse_bars(data: bytes):
    bars = []
    for f, w, payload in parse_msg(data):
        if f != 1 or w != 2:
            continue
        by = {}
        for f2, w2, v in parse_msg(payload):
            if w2 == 2 and isinstance(v, bytes):
                if f2 == 1:
                    by["t"] = field_ts(v)
                else:
                    s = field_str(v)
                    if s is not None:
                        by[f2] = float(s)
            elif w2 == 0 and f2 == 1:
                by["t"] = v
        # 2/4/6/8 are the native quote (WPLS). 3/5/7/9 are the USD print Dex draws.
        if by.get("t") and all(k in by for k in (3, 5, 7, 9)):
            o, h, l, c = by[3], by[5], by[7], by[9]
            if min(o, h, l, c) <= 0:
                continue
            bars.append({"t": by["t"], "o": o, "h": h, "l": l, "c": c})
    bars.sort(key=lambda b: b["t"])
    return bars


if __name__ == "__main__":
    PAIR = "0xE56043671df55dE5CDf8459710433C10324DE0aE"
    QUOTE = "0xefD766cCb38EaF1dfd701853BFCe31359239F305"
    CIRC = "8591517438894"

    combos = []
    for res in (15, 12, 14, 13, 11, 10):
        for btype in (1, 0):
            for usd in (1, 0):
                for cb in (500, 329, 1000):
                    combos.append((res, btype, usd, cb, True))
                    combos.append((res, btype, usd, cb, False))

    seen = set()
    for res, btype, usd, cb, use_circ in combos:
        key_ = (res, btype, usd, cb, use_circ)
        if key_ in seen:
            continue
        seen.add(key_)
        msg = build(
            "pulsechain",
            "uniswap",
            PAIR,
            QUOTE,
            resolution=res,
            bar_type=btype,
            count_back=cb,
            usd_only=usd,
            circulating=CIRC if use_circ else None,
        )
        try:
            data = fetch(msg)
        except Exception as e:
            print(f"res={res} type={btype} usd={usd} cb={cb} circ={use_circ} FAIL {e}")
            continue
        bars = parse_bars(data)
        if not bars:
            if len(data) > 0:
                floats = re.findall(rb"\d+\.\d+", data)
                sample = [x.decode() for x in floats[:4]]
                print(
                    f"res={res} type={btype} usd={usd} cb={cb} circ={use_circ} len={len(data)} bars=0 sample={sample}"
                )
            else:
                print(f"res={res} type={btype} usd={usd} cb={cb} circ={use_circ} empty")
            continue
        span = (bars[-1]["t"] - bars[0]["t"]) / 86400
        dt = bars[1]["t"] - bars[0]["t"] if len(bars) > 1 else 0
        print(
            f"res={res} type={btype} usd={usd} cb={cb} circ={use_circ} bars={len(bars)} "
            f"span_d={span:.1f} dt={dt} cN={bars[-1]['c']:.8g}"
        )
        if span > 60 and 0 < bars[-1]["c"] < 1:
            Path("_dex_daily.json").write_text(
                json.dumps({"n": len(bars), "first": bars[:2], "last": bars[-2:]}, indent=2)
            )
            Path("_dex_daily.bin").write_bytes(data)
            print("SAVED daily history")
            break
    else:
        print("done — no long daily saved")
