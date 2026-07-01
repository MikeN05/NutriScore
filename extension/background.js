// NutriScore Service Worker

chrome.runtime.onInstalled.addListener(() => {
  console.log("NutriScore extension installed");
});

// Listen for messages from popup or content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_PROFILE_ID") {
    chrome.storage.local.get(["nutriscore_profile_id"], (result) => {
      sendResponse({ profileId: result.nutriscore_profile_id ?? null });
    });
    return true; // async
  }

  if (message.type === "CART_ITEMS_DETECTED") {
    // Badge update when items detected
    const count = message.count ?? 0;
    chrome.action.setBadgeText({ text: count > 0 ? String(count) : "" });
    chrome.action.setBadgeBackgroundColor({ color: "#2E7D32" });
  }
});
