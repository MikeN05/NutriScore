// NutriScore Content Script — runs on supported supermarket pages

(function () {
  "use strict";

  let lastCount = 0;

  function extractCartItems() {
    const items = [];
    const seen = new Set();

    function tryAdd(name, quantity = 1) {
      name = (name ?? "").trim().replace(/\s+/g, " ");
      if (!name || name.length < 3 || seen.has(name)) return;
      seen.add(name);
      items.push({ name, quantity });
    }

    // Amazon Fresh / Whole Foods
    document.querySelectorAll('[data-name]').forEach((el) => {
      const name = el.getAttribute("data-name");
      const qty = parseInt(el.closest("[data-quantity]")?.getAttribute("data-quantity") ?? "1");
      if (name) tryAdd(name, qty || 1);
    });

    // Walmart
    document.querySelectorAll('[data-testid*="cart-item"]').forEach((el) => {
      const nameEl = el.querySelector('[data-testid*="name"], .product-name, h3, h4');
      const qtyEl = el.querySelector('[data-testid*="quantity"], input[type="number"]');
      if (!nameEl) return;
      const qty = parseInt(qtyEl?.value ?? qtyEl?.textContent ?? "1") || 1;
      tryAdd(nameEl.textContent, qty);
    });

    // Instacart
    document.querySelectorAll('[class*="line_item"], [class*="LineItem"]').forEach((el) => {
      const nameEl = el.querySelector('[class*="item_name"], [class*="ItemName"]');
      const qtyEl = el.querySelector('[class*="qty"], [class*="quantity"]');
      if (!nameEl) return;
      const qty = parseInt(qtyEl?.textContent ?? "1") || 1;
      tryAdd(nameEl.textContent, qty);
    });

    // Kroger / generic
    document.querySelectorAll('[class*="CartItem"], [class*="cart__item"]').forEach((el) => {
      const nameEl = el.querySelector('[class*="productName"], [class*="product-title"], h3, h4');
      const qtyEl = el.querySelector('[class*="quantity"], [class*="count"], input');
      if (!nameEl) return;
      const qty = parseInt(qtyEl?.value ?? qtyEl?.textContent ?? "1") || 1;
      tryAdd(nameEl.textContent, qty);
    });

    return items;
  }

  function notifyBackground(items) {
    const count = items.length;
    if (count !== lastCount) {
      lastCount = count;
      chrome.runtime.sendMessage({ type: "CART_ITEMS_DETECTED", count });
    }
  }

  function scan() {
    const items = extractCartItems();
    notifyBackground(items);
  }

  // Initial scan + re-scan on DOM changes
  scan();
  const observer = new MutationObserver(() => scan());
  observer.observe(document.body, { childList: true, subtree: true });
})();
