/**
 * One visit per browser session. Same pixel as the HEX TV Guide, tagged as this chart.
 */
(() => {
  "use strict";

  const COUNT_URL =
    "https://script.google.com/macros/s/AKfycbwSS6alY-CPq0jURZY6ktjB2PLqn9rfG3qwEbwdtU8GX1Ld5nk1FXBhZ2-JltZvA0KKJQ/exec";
  const KEY = "ftb-visit";

  try {
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, "1");
  } catch {
    return;
  }

  const hit = new Image();
  hit.referrerPolicy = "no-referrer";
  hit.src = COUNT_URL + "?site=chart&ts=" + Date.now();
})();
