// NutriScore Service Worker (Manifest V3)

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") {
    // Open onboarding on first install
    chrome.tabs.create({ url: "https://nutriscore.replit.app/profile/setup" });
  }
});

// Update badge when content script reports cart item count
chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== "CART_ITEMS_DETECTED") return;

  const count = Number(message.count) || 0;
  const badgeText = count > 0 ? (count > 99 ? "99+" : String(count)) : "";

  chrome.action.setBadgeText({ text: badgeText });
  chrome.action.setBadgeBackgroundColor({ color: "#2E7D32" });
});
