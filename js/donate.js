/**
 * Hosted tip jar — Ed25519 verify + bunker fallback.
 * Same protocol as Pulse Sandbox / ihelpmaybe.github.io/donate.json.
 * No analytics. No outbound posts. LocalStorage only stores last seen donate.json date.
 */
(() => {
  "use strict";

  const DONATE_JSON_URL = "https://ihelpmaybe.github.io/donate.json";
  const DONATE_PUBKEY_SPKI_B64 =
    "MCowBQYDK2VwAyEAL0vlzfs/pP7qrgq3K61S1MisC0YCCSTJuiOrrVXlw2w=";

  const FALLBACK = {
    label: "Tip jar (PLS / PulseChain)",
    address: "0x64fB4919D9336a059cbD5F4428E319d0F232F64d",
  };

  const ADDR_RE = /^0x[a-fA-F0-9]{40}$/;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const SEEN_KEY = "ihmb-donate-updated";
  const MAX_FUTURE_DAYS = 2;

  let current = { ...FALLBACK, source: "fallback" };

  function b64ToU8(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function dateOk(updated) {
    if (!DATE_RE.test(updated)) return false;
    const t = Date.parse(`${updated}T00:00:00Z`);
    if (!Number.isFinite(t)) return false;
    if (t > Date.now() + MAX_FUTURE_DAYS * 86_400_000) return false;
    try {
      const prev = localStorage.getItem(SEEN_KEY);
      if (prev && updated < prev) return false;
    } catch {
      /* ignore */
    }
    return true;
  }

  function rememberUpdated(updated) {
    try {
      const prev = localStorage.getItem(SEEN_KEY);
      if (!prev || updated > prev) localStorage.setItem(SEEN_KEY, updated);
    } catch {
      /* ignore */
    }
  }

  async function verifyDonateSig(v, updated, address, label, sigB64) {
    if (!globalThis.crypto?.subtle) return false;
    try {
      const key = await crypto.subtle.importKey(
        "spki",
        b64ToU8(DONATE_PUBKEY_SPKI_B64),
        { name: "Ed25519" },
        false,
        ["verify"]
      );
      const msg = new TextEncoder().encode(
        `v${v}\n${updated}\n${address.toLowerCase()}\n${label}`
      );
      return crypto.subtle.verify("Ed25519", key, b64ToU8(sigB64), msg);
    } catch {
      return false;
    }
  }

  async function resolveDonate(timeoutMs = 2500) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(DONATE_JSON_URL, {
        signal: ctrl.signal,
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!res.ok) return { ...FALLBACK, source: "fallback" };
      const data = await res.json();
      const v = Number(data.v ?? 0);
      const updated = String(data.updated ?? "");
      const sig = String(data.sig ?? "");
      const address = data.pulse?.address ?? data.address ?? "";
      const label = data.pulse?.label ?? data.label ?? FALLBACK.label;
      if (v !== 1 || !sig || !ADDR_RE.test(address) || !dateOk(updated)) {
        return { ...FALLBACK, source: "fallback" };
      }
      const ok = await verifyDonateSig(v, updated, address, label, sig);
      if (!ok) return { ...FALLBACK, source: "fallback" };
      rememberUpdated(updated);
      return { label, address, source: "remote" };
    } catch {
      return { ...FALLBACK, source: "fallback" };
    } finally {
      window.clearTimeout(timer);
    }
  }

  function paint() {
    const label = document.getElementById("donate-label");
    const addr = document.getElementById("donate-address");
    const src = document.getElementById("donate-source");
    if (label) label.textContent = current.label;
    if (addr) {
      addr.textContent = current.address;
      addr.title = current.address;
    }
    if (src) {
      src.textContent =
        current.source === "remote" ? "signed donate.json" : "bunker fallback";
    }
  }

  async function copyDonate() {
    const addr = document.getElementById("donate-address");
    try {
      await navigator.clipboard.writeText(current.address);
      if (addr) {
        addr.dataset.copied = "1";
        window.setTimeout(() => {
          delete addr.dataset.copied;
        }, 1200);
      }
    } catch {
      window.prompt("Copy donation address", current.address);
    }
  }

  async function boot() {
    const addr = document.getElementById("donate-address");
    if (addr) {
      addr.setAttribute("role", "button");
      addr.tabIndex = 0;
      addr.title = "Click to copy";
      addr.addEventListener("click", copyDonate);
      addr.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          copyDonate();
        }
      });
    }
    paint();
    current = await resolveDonate();
    paint();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.TBCDonate = { get: () => ({ ...current }), resolveDonate, FALLBACK };
})();
