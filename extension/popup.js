// NutriScore Chrome Extension — Popup
// All DOM manipulation uses textContent / createElement to prevent XSS.

/** @type {string} Update this to your deployed domain before publishing. */
const API_BASE = "https://nutriscore.replit.app/api";
const DASHBOARD_BASE = "https://nutriscore.replit.app";

const STORAGE_PROFILE_KEY = "nutriscore_profile_id";
const STORAGE_ANALYSIS_KEY = "nutriscore_last_analysis_id";

const SCORE_COLORS = {
  Excellent: "#2E7D32",
  Good: "#66BB6A",
  Fair: "#FFB300",
  Poor: "#F57C00",
  Critical: "#D32F2F",
};

/** State */
let detectedItems = [];
let profileId = null;
let lastAnalysisId = null;

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Create a text node (safe — no innerHTML) */
function text(str) {
  return document.createTextNode(String(str ?? ""));
}

/** Show one view, hide all others */
function showView(name) {
  ["main", "setup", "loading", "results"].forEach((v) => {
    const el = document.getElementById(v);
    if (el) el.style.display = v === name ? "block" : "none";
  });
}

/** Abort-signal-backed fetch with timeout */
async function fetchWithTimeout(url, options = {}, timeoutMs = 10_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────

async function init() {
  try {
    const stored = await chrome.storage.local.get([STORAGE_PROFILE_KEY, STORAGE_ANALYSIS_KEY]);
    profileId = stored[STORAGE_PROFILE_KEY] ?? null;
    lastAnalysisId = stored[STORAGE_ANALYSIS_KEY] ?? null;
  } catch {
    profileId = null;
    lastAnalysisId = null;
  }

  if (!profileId) {
    showView("setup");
    return;
  }

  showView("main");
  updateProfileBar();
  await detectCartItems();
}

// ── Profile bar ───────────────────────────────────────────────────────────────

async function updateProfileBar() {
  const bar = document.getElementById("profile-bar");
  const nameEl = document.getElementById("profile-name-text");
  if (!bar || !nameEl) return;

  bar.style.display = "flex";
  nameEl.textContent = `Profile #${profileId}`;

  try {
    const resp = await fetchWithTimeout(`${API_BASE}/profiles/${profileId}`);
    if (resp.ok) {
      const profile = await resp.json();
      const safeName = String(profile.firstName ?? "").slice(0, 50);
      nameEl.textContent = `${safeName}'s Profile`;
      const resultsName = document.getElementById("results-profile-name");
      if (resultsName) resultsName.textContent = `${safeName}'s Profile`;
    }
  } catch {
    // Network failure — keep the fallback name
  }
}

// ── Cart detection ────────────────────────────────────────────────────────────

async function detectCartItems() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    renderItems([]);
    return;
  }

  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractCartItemsFromPage,
    });
    detectedItems = Array.isArray(result?.result) ? result.result : [];
  } catch {
    detectedItems = [];
  }

  renderItems(detectedItems);
}

/** Injected into the page — runs in a separate context, no closures allowed. */
function extractCartItemsFromPage() {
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
  document.querySelectorAll("[data-testid*='cart-item'], .cart-item, [class*='CartItem']").forEach((el) => {
    const nameEl = el.querySelector("[data-testid*='name'], .product-name, h3, h4, [class*='productName']");
    const qtyEl = el.querySelector("[data-testid*='quantity'], [class*='quantity'], input[type='number']");
    if (!nameEl) return;
    tryAdd(nameEl.textContent, qtyEl?.value ?? qtyEl?.textContent);
  });

  // Instacart
  document.querySelectorAll("[class*='line_item'], [class*='LineItem'], [class*='cart__item']").forEach((el) => {
    const nameEl = el.querySelector("[class*='item_name'], [class*='ItemName'], [class*='product-title']");
    const qtyEl = el.querySelector("[class*='qty'], [class*='quantity'], [class*='count']");
    if (!nameEl) return;
    tryAdd(nameEl.textContent, qtyEl?.textContent);
  });

  return items.slice(0, 100); // hard cap
}

function renderItems(items) {
  const container = document.getElementById("cart-items");
  const analyzeBtn = document.getElementById("btn-analyze");
  if (!container || !analyzeBtn) return;

  // Clear safely
  while (container.firstChild) container.removeChild(container.firstChild);

  if (items.length === 0) {
    const msg = document.createElement("div");
    msg.className = "item-empty";
    msg.appendChild(text("No cart items detected on this page. Navigate to a supported supermarket cart page."));
    container.appendChild(msg);
    analyzeBtn.disabled = true;
    return;
  }

  analyzeBtn.disabled = !profileId;

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "item-row";

    const nameSpan = document.createElement("span");
    nameSpan.className = "item-name";
    nameSpan.appendChild(text(item.name));

    const qtySpan = document.createElement("span");
    qtySpan.className = "item-qty";
    qtySpan.appendChild(text(`×${item.quantity}`));

    row.appendChild(nameSpan);
    row.appendChild(qtySpan);
    container.appendChild(row);
  });

  const statusEl = document.getElementById("cart-status");
  if (statusEl) {
    statusEl.style.display = "flex";
    statusEl.className = "status status-success";
    while (statusEl.firstChild) statusEl.removeChild(statusEl.firstChild);
    statusEl.appendChild(text(`${items.length} item${items.length !== 1 ? "s" : ""} detected`));
  }
}

// ── Analysis ──────────────────────────────────────────────────────────────────

async function runAnalysis() {
  if (!profileId || detectedItems.length === 0) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const supermarket = detectSupermarket(tab?.url ?? "");

  showView("loading");

  try {
    const resp = await fetchWithTimeout(
      `${API_BASE}/analysis/analyze`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, supermarket, items: detectedItems }),
      },
      15_000,
    );

    if (!resp.ok) {
      const body = await resp.json().catch(() => ({}));
      throw new Error(body.error ?? `Server returned ${resp.status}`);
    }

    const analysis = await resp.json();

    await chrome.storage.local.set({ [STORAGE_ANALYSIS_KEY]: analysis.id });
    lastAnalysisId = analysis.id;

    renderResults(analysis);
    showView("results");
  } catch (err) {
    showView("main");
    const statusEl = document.getElementById("cart-status");
    if (statusEl) {
      statusEl.style.display = "flex";
      statusEl.className = "status status-error";
      while (statusEl.firstChild) statusEl.removeChild(statusEl.firstChild);
      const msg = err instanceof Error && err.name === "AbortError"
        ? "Request timed out. Check your connection."
        : "Analysis failed. Is the dashboard running?";
      statusEl.appendChild(text(msg));
    }
  }
}

function detectSupermarket(url) {
  const map = [
    ["amazon.com", "Amazon Fresh"],
    ["walmart.com", "Walmart"],
    ["instacart.com", "Instacart"],
    ["kroger.com", "Kroger"],
    ["target.com", "Target"],
    ["costco.com", "Costco"],
    ["wholefoodsmarket.com", "Whole Foods"],
    ["safeway.com", "Safeway"],
  ];
  for (const [domain, name] of map) {
    if (url.includes(domain)) return name;
  }
  return "Online Grocery";
}

function renderResults(analysis) {
  const color = SCORE_COLORS[analysis.scoreLabel] ?? "#2E7D32";
  const circumference = 141.37;
  const dashOffset = circumference * (1 - Math.min(100, Math.max(0, analysis.score)) / 100);

  const arc = document.getElementById("score-arc");
  const scoreNum = document.getElementById("score-number");
  const scoreBadge = document.getElementById("score-badge");
  const scoreMeta = document.getElementById("score-meta");

  if (arc) { arc.style.stroke = color; arc.style.strokeDashoffset = String(dashOffset); }
  if (scoreNum) { scoreNum.style.color = color; scoreNum.textContent = String(analysis.score); }
  if (scoreBadge) { scoreBadge.style.background = color; scoreBadge.textContent = analysis.scoreLabel; }
  if (scoreMeta) {
    scoreMeta.textContent = `${analysis.nutritionSummary?.itemCount ?? 0} items analyzed`;
  }

  // Warnings
  const warningsSection = document.getElementById("warnings-section");
  const warningsList = document.getElementById("warnings-list");
  if (warningsSection && warningsList && Array.isArray(analysis.warnings) && analysis.warnings.length > 0) {
    warningsSection.style.display = "block";
    while (warningsList.firstChild) warningsList.removeChild(warningsList.firstChild);
    analysis.warnings.slice(0, 3).forEach((w) => {
      const div = document.createElement("div");
      div.className = "warning-item";

      const icon = document.createElement("span");
      icon.className = "warning-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "⚠";

      const msg = document.createElement("span");
      msg.appendChild(text(w));

      div.appendChild(icon);
      div.appendChild(msg);
      warningsList.appendChild(div);
    });
  }

  // Recommendations
  const recsSection = document.getElementById("recs-section");
  const recsList = document.getElementById("recs-list");
  if (recsSection && recsList && Array.isArray(analysis.recommendations) && analysis.recommendations.length > 0) {
    recsSection.style.display = "block";
    while (recsList.firstChild) recsList.removeChild(recsList.firstChild);
    analysis.recommendations.slice(0, 3).forEach((r) => {
      const item = document.createElement("div");
      item.className = "rec-item";

      const swap = document.createElement("div");
      swap.className = "rec-swap";

      const from = document.createElement("span");
      from.className = "rec-from";
      from.appendChild(text(r.originalItem));

      const arrow = document.createElement("span");
      arrow.className = "rec-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "→";

      const to = document.createElement("span");
      to.className = "rec-to";
      to.appendChild(text(r.suggestedItem));

      const pts = document.createElement("span");
      pts.className = "rec-pts";
      pts.setAttribute("aria-label", `+${r.expectedScoreImprovement} points`);
      pts.textContent = `+${r.expectedScoreImprovement}`;

      swap.appendChild(from);
      swap.appendChild(arrow);
      swap.appendChild(to);
      swap.appendChild(pts);

      const reason = document.createElement("div");
      reason.className = "rec-reason";
      reason.appendChild(text(r.reason));

      item.appendChild(swap);
      item.appendChild(reason);
      recsList.appendChild(item);
    });
  }
}

// ── Event listeners ───────────────────────────────────────────────────────────

function openTab(url) {
  chrome.tabs.create({ url }).catch(() => {});
}

document.getElementById("btn-analyze")?.addEventListener("click", runAnalysis);
document.getElementById("btn-open-dashboard")?.addEventListener("click", () => openTab(DASHBOARD_BASE));
document.getElementById("btn-go-setup")?.addEventListener("click", () => openTab(`${DASHBOARD_BASE}/profile/setup`));
document.getElementById("btn-view-full")?.addEventListener("click", () => {
  if (lastAnalysisId) openTab(`${DASHBOARD_BASE}/analysis/${lastAnalysisId}`);
});
document.getElementById("btn-new-analysis")?.addEventListener("click", () => {
  detectedItems = [];
  showView("main");
  detectCartItems();
});
document.getElementById("btn-change-profile")?.addEventListener("click", () => {
  openTab(`${DASHBOARD_BASE}/profile/setup`);
});

// ── Bootstrap ─────────────────────────────────────────────────────────────────
init();
