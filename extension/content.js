// NutriScore Content Script — injected into supported supermarket pages.
// Uses strict mode and no DOM mutation — read-only extraction only.

(function () {
  "use strict";

  let lastCount = -1; // -1 = uninitialised

  function extractCartItems() {
    const items = [];
    const seen = new Set();

    function tryAdd(name, quantity) {
      const clean = String(name ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
      const qty = Math.max(1, parseInt(quantity) || 1);
      if (clean.length < 3 || seen.has(clean)) return;
      seen.add(clean);
      items.push({ name: clean, quantity: qty });
    }

    // Amazon
    document.querySelectorAll("[data-name]").forEach((el) => {
      const n = el.getAttribute("data-name");
      const q = el.closest("[data-quantity]")?.getAttribute("data-quantity");
      if (n) tryAdd(n, q);
    });

    // Walmart / generic
    document
      .querySelectorAll("[data-testid*='cart-item'], .cart-item, [class*='CartItem']")
      .forEach((el) => {
        const nameEl = el.querySelector(
          "[data-testid*='name'], .product-name, h3, h4, [class*='productName']",
        );
        const qtyEl = el.querySelector(
          "[data-testid*='quantity'], [class*='quantity'], input[type='number']",
        );
        if (!nameEl) return;
        tryAdd(nameEl.textContent, qtyEl?.value ?? qtyEl?.textContent);
      });

    // Instacart
    document
      .querySelectorAll("[class*='line_item'], [class*='LineItem'], [class*='cart__item']")
      .forEach((el) => {
        const nameEl = el.querySelector(
          "[class*='item_name'], [class*='ItemName'], [class*='product-title']",
        );
        const qtyEl = el.querySelector("[class*='qty'], [class*='quantity'], [class*='count']");
        if (!nameEl) return;
        tryAdd(nameEl.textContent, qtyEl?.textContent);
      });

    return items.slice(0, 100);
  }

  function scan() {
    const items = extractCartItems();
    const count = items.length;
    if (count === lastCount) return; // no change — skip message
    lastCount = count;

    try {
      chrome.runtime.sendMessage({ type: "CART_ITEMS_DETECTED", count });
    } catch {
      // Extension context may have been invalidated — stop observing.
      observer.disconnect();
    }
  }

  // Debounce DOM mutations to avoid flooding on dynamic pages
  let debounceTimer = null;

  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(scan, 500);
  });

  scan();
  observer.observe(document.body, { childList: true, subtree: true });
})();
