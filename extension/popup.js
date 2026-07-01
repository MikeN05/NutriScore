// NutriScore Chrome Extension Popup

const API_BASE = "https://nutriscore.replit.app/api";
const DASHBOARD_BASE = "https://nutriscore.replit.app";
const PROFILE_KEY = "nutriscore_profile_id";
const LAST_ANALYSIS_KEY = "nutriscore_last_analysis_id";

const SCORE_COLORS = {
  Excellent: "#2E7D32",
  Good: "#66BB6A",
  Fair: "#FFB300",
  Poor: "#F57C00",
  Critical: "#D32F2F",
};

let detectedItems = [];
let profileId = null;
let lastAnalysisId = null;

// ─── Init ───────────────────────────────────────────────────────────────────

async function init() {
  const stored = await chrome.storage.local.get([PROFILE_KEY, LAST_ANALYSIS_KEY]);
  profileId = stored[PROFILE_KEY] ?? null;
  lastAnalysisId = stored[LAST_ANALYSIS_KEY] ?? null;

  if (!profileId) {
    showView("setup");
    return;
  }

  showView("main");
  updateProfileBar(profileId);
  await detectCartItems();
}

// ─── Views ───────────────────────────────────────────────────────────────────

function showView(view) {
  ["main", "setup", "loading", "results"].forEach((v) => {
    document.getElementById(v).style.display = v === view ? "block" : "none";
  });
}

// ─── Profile ─────────────────────────────────────────────────────────────────

async function updateProfileBar(id) {
  document.getElementById("profile-bar").style.display = "flex";
  document.getElementById("no-profile-notice").style.display = "none";
  try {
    const resp = await fetch(`${API_BASE}/profiles/${id}`);
    if (resp.ok) {
      const profile = await resp.json();
      document.getElementById("profile-name-text").textContent = `${profile.firstName}'s Profile`;
      document.getElementById("results-profile-name").textContent = `${profile.firstName}'s Profile`;
    } else {
      document.getElementById("profile-name-text").textContent = `Profile #${id}`;
    }
  } catch {
    document.getElementById("profile-name-text").textContent = `Profile #${id}`;
  }
}

// ─── Cart detection ──────────────────────────────────────────────────────────

async function detectCartItems() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return renderItems([]);

  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractCartItems,
    });
    detectedItems = result?.result ?? [];
  } catch {
    detectedItems = [];
  }

  renderItems(detectedItems);
}

function renderItems(items) {
  const container = document.getElementById("cart-items");
  const analyzeBtn = document.getElementById("btn-analyze");

  if (items.length === 0) {
    container.innerHTML = `<div class="item-empty">No cart items detected on this page.<br/>Navigate to a supported supermarket cart page.</div>`;
    analyzeBtn.disabled = true;
    return;
  }

  analyzeBtn.disabled = !profileId;
  container.innerHTML = items
    .map(
      (item) => `
    <div class="item-row">
      <span class="item-name">${escHtml(item.name)}</span>
      <span class="item-qty">×${item.quantity}</span>
    </div>
  `,
    )
    .join("");

  const statusEl = document.getElementById("cart-status");
  statusEl.style.display = "flex";
  statusEl.className = "status status-success";
  statusEl.innerHTML = `<span>&#10003;</span><span>${items.length} item${items.length !== 1 ? "s" : ""} detected</span>`;
}

// Injected into page — no closure access, must be self-contained
function extractCartItems() {
  const items = [];
  const seen = new Set();

  function tryAdd(name, quantity = 1) {
    name = name.trim().replace(/\s+/g, " ");
    if (!name || name.length < 3 || seen.has(name)) return;
    seen.add(name);
    items.push({ name, quantity });
  }

  // Amazon
  document.querySelectorAll('[data-name]').forEach((el) => {
    const name = el.getAttribute("data-name");
    const qty = parseInt(el.closest("[data-quantity]")?.getAttribute("data-quantity") ?? "1");
    if (name) tryAdd(name, qty);
  });

  // Walmart, generic cart selectors
  document.querySelectorAll('[data-item-id], [data-testid*="cart-item"], .cart-item, [class*="CartItem"]').forEach((el) => {
    const nameEl = el.querySelector('[data-testid*="name"], .product-name, h3, h4, [class*="productName"], [class*="item-name"]');
    if (!nameEl) return;
    const qtyEl = el.querySelector('[data-testid*="quantity"], [class*="quantity"], input[type="number"]');
    const qty = parseInt(qtyEl?.value ?? qtyEl?.textContent ?? "1") || 1;
    tryAdd(nameEl.textContent ?? "", qty);
  });

  // Instacart
  document.querySelectorAll('[class*="line_item"], [class*="LineItem"], [class*="cart__item"]').forEach((el) => {
    const nameEl = el.querySelector('[class*="item_name"], [class*="ItemName"], [class*="product-title"]');
    const qtyEl = el.querySelector('[class*="qty"], [class*="quantity"], [class*="count"]');
    if (!nameEl) return;
    const qty = parseInt(qtyEl?.textContent ?? "1") || 1;
    tryAdd(nameEl.textContent ?? "", qty);
  });

  // Generic: look for cart-like table rows
  if (items.length === 0) {
    document.querySelectorAll("tr").forEach((row) => {
      const cells = row.querySelectorAll("td");
      if (cells.length >= 2) {
        const name = cells[0]?.textContent?.trim() ?? "";
        const qtyText = cells[1]?.textContent?.trim() ?? "1";
        const qty = parseInt(qtyText) || 1;
        if (name.length > 4 && name.length < 120) tryAdd(name, qty);
      }
    });
  }

  return items;
}

// ─── Analysis ────────────────────────────────────────────────────────────────

async function analyzeCart() {
  if (!profileId || detectedItems.length === 0) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const supermarket = detectSupermarket(tab?.url ?? "");

  showView("loading");

  try {
    const resp = await fetch(`${API_BASE}/analysis/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId, supermarket, items: detectedItems }),
    });

    if (!resp.ok) throw new Error("Analysis failed");
    const analysis = await resp.json();

    await chrome.storage.local.set({ [LAST_ANALYSIS_KEY]: analysis.id });
    lastAnalysisId = analysis.id;

    renderResults(analysis);
    showView("results");
  } catch (err) {
    showView("main");
    const statusEl = document.getElementById("cart-status");
    statusEl.style.display = "flex";
    statusEl.className = "status status-error";
    statusEl.innerHTML = `<span>Analysis failed. Is the dashboard running?</span>`;
  }
}

function detectSupermarket(url) {
  if (url.includes("amazon.com")) return "Amazon Fresh";
  if (url.includes("walmart.com")) return "Walmart";
  if (url.includes("instacart.com")) return "Instacart";
  if (url.includes("kroger.com")) return "Kroger";
  if (url.includes("target.com")) return "Target";
  if (url.includes("costco.com")) return "Costco";
  if (url.includes("wholefoodsmarket.com")) return "Whole Foods";
  if (url.includes("safeway.com")) return "Safeway";
  return "Online Grocery";
}

function renderResults(analysis) {
  const scoreColors = {
    Excellent: "#2E7D32",
    Good: "#66BB6A",
    Fair: "#FFB300",
    Poor: "#F57C00",
    Critical: "#D32F2F",
  };

  const color = scoreColors[analysis.scoreLabel] ?? "#2E7D32";
  const circumference = 141.37;
  const dashOffset = circumference * (1 - analysis.score / 100);

  document.getElementById("score-arc").style.stroke = color;
  document.getElementById("score-arc").style.strokeDashoffset = dashOffset;
  document.getElementById("score-number").textContent = analysis.score;
  document.getElementById("score-number").style.color = color;
  document.getElementById("score-badge").textContent = analysis.scoreLabel;
  document.getElementById("score-badge").style.background = color;
  document.getElementById("score-meta").textContent =
    `${analysis.nutritionSummary?.itemCount ?? 0} items analyzed`;

  const warningsSection = document.getElementById("warnings-section");
  const warningsList = document.getElementById("warnings-list");
  if (analysis.warnings?.length > 0) {
    warningsSection.style.display = "block";
    warningsList.innerHTML = analysis.warnings
      .slice(0, 3)
      .map(
        (w) => `<div class="warning-item"><span class="warning-icon">&#9888;</span><span>${escHtml(w)}</span></div>`,
      )
      .join("");
  }

  const recsSection = document.getElementById("recs-section");
  const recsList = document.getElementById("recs-list");
  if (analysis.recommendations?.length > 0) {
    recsSection.style.display = "block";
    recsList.innerHTML = analysis.recommendations
      .slice(0, 3)
      .map(
        (r) => `
      <div class="rec-item">
        <div class="rec-swap">
          <span class="rec-from">${escHtml(r.originalItem)}</span>
          <span class="rec-arrow">&#8594;</span>
          <span class="rec-to">${escHtml(r.suggestedItem)}</span>
          <span class="rec-pts">+${r.expectedScoreImprovement}</span>
        </div>
        <div class="rec-reason">${escHtml(r.reason)}</div>
      </div>
    `,
      )
      .join("");
  }
}

// ─── Event listeners ──────────────────────────────────────────────────────────

document.getElementById("btn-analyze")?.addEventListener("click", analyzeCart);

document.getElementById("btn-open-dashboard")?.addEventListener("click", () => {
  chrome.tabs.create({ url: DASHBOARD_BASE });
});

document.getElementById("btn-go-setup")?.addEventListener("click", () => {
  chrome.tabs.create({ url: `${DASHBOARD_BASE}/profile/setup` });
});

document.getElementById("btn-view-full")?.addEventListener("click", () => {
  if (lastAnalysisId) {
    chrome.tabs.create({ url: `${DASHBOARD_BASE}/analysis/${lastAnalysisId}` });
  }
});

document.getElementById("btn-new-analysis")?.addEventListener("click", () => {
  detectedItems = [];
  showView("main");
  detectCartItems();
});

document.getElementById("btn-change-profile")?.addEventListener("click", () => {
  chrome.tabs.create({ url: `${DASHBOARD_BASE}/profile/setup` });
});

// ─── Utils ────────────────────────────────────────────────────────────────────

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ─── Run ──────────────────────────────────────────────────────────────────────

init();
