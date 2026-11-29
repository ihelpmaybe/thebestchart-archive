/**
 * Hosted tip jar — Ed25519 verify + bunker fallback.
 * Same protocol as pulse-sandbox resolveDonate / ihelpmaybe.github.io/donate.json.
 */
(() => {
  "use strict";

  const DONATE_JSON_URL = "https://ihelpmaybe.github.io/donate.json";
  const DONATE_PUBKEY_SPKI_B64 =
    "MCowBQYDK2VwAyEAL0vlzfs/pP7qrgq3K61S1MisC0YCCSTJuiOrrVXlw2w=";

  /** Fallback = project-tip-jar (bunker #2) from donation-addresses.json */
  const FALLBACK = {
    label: "Tip jar (PLS / PulseChain)",
    address: "0x64fB4919D9336a059cbD5F4428E319d0F232F64d",
  };

  const ADDR_RE = /^0x[a-fA-F0-9]{40}$/;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const SEEN_KEY = "ihmb-donate-updated";
  const MAX_FUTURE_DAYS = 2;

  /** @type {{ label: string, address: string, source: "remote"|"fallback" }} */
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

  function shortAddr(a) {
    return a.slice(0, 6) + "…" + a.slice(-4);
  }

  function paint() {
    const label = document.getElementById("donate-label");
    const addr = document.getElementById("donate-address");
    const src = document.getElementById("donate-source");
    const btn = document.getElementById("donate-copy");
    const scan = document.getElementById("donate-scan");
    if (label) label.textContent = current.label;
    if (addr) {
      addr.textContent = current.address;
      addr.title = current.address;
    }
    if (src) {
      src.textContent =
        current.source === "remote"
          ? "signed donate.json"
          : "bunker fallback";
    }
    if (btn) btn.dataset.address = current.address;
    if (scan) {
      scan.href = "https://scan.pulsechain.com/address/" + current.address;
    }
  }

  async function copyDonate() {
    const a = current.address;
    try {
      await navigator.clipboard.writeText(a);
      const btn = document.getElementById("donate-copy");
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = "Copied";
        window.setTimeout(() => {
          btn.textContent = prev;
        }, 1200);
      }
    } catch {
      window.prompt("Copy donation address", a);
    }
  }

  function openDonate() {
    document.getElementById("donate-dialog")?.showModal();
  }

  function wire() {
    document.getElementById("open-donate")?.addEventListener("click", openDonate);
    document.getElementById("donate-copy")?.addEventListener("click", copyDonate);
    document.getElementById("close-donate")?.addEventListener("click", () => {
      document.getElementById("donate-dialog")?.close();
    });
    document.getElementById("donate-dialog")?.addEventListener("click", (e) => {
      if (e.target === document.getElementById("donate-dialog")) {
        document.getElementById("donate-dialog").close();
      }
    });
  }

  async function boot() {
    wire();
    paint();
    current = await resolveDonate();
    paint();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.TBCDonate = {
    get: () => ({ ...current }),
    resolveDonate,
    FALLBACK,
    shortAddr,
  };
})();
