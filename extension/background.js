// PaperBridge MV3 Service Worker
// Synchronization is performed on extension open (no background polling).
chrome.runtime.onInstalled.addListener(() => {
  // No-op: credentials and cache are managed via chrome.storage.local
});
