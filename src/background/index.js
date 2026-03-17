import { networkHandlers } from './handlers/network.js';
import { domHandlers } from './handlers/dom.js';
import { storageHandlers } from './handlers/storage.js';

// ─── Handler Registry ───
const handlerModules = [networkHandlers, domHandlers, storageHandlers];

const handlers = Object.assign({}, ...handlerModules);

// ─── Message Router ───
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Validate message shape
  if (!message || typeof message.type !== 'string') {
    console.warn('[BG] Invalid message received:', message);
    return false;
  }

  // Skip internal handler keys
  if (message.type.startsWith('__')) return false;

  const handler = handlers[message.type];
  if (!handler) {
    console.warn(`[BG] Unknown message type: ${message.type}`);
    return false;
  }

  try {
    const result = handler(message, sender);

    // Support async handlers
    if (result instanceof Promise) {
      result
        .then((data) => sendResponse(data))
        .catch((err) => {
          console.error(`[BG] Handler error (${message.type}):`, err);
          sendResponse({ error: err.message });
        });
      return true; // Keep channel open for async
    }

    if (result !== undefined) {
      sendResponse(result);
    }
  } catch (err) {
    console.error(`[BG] Handler error (${message.type}):`, err);
    sendResponse({ error: err.message });
  }

  return false;
});

// ─── Sidepanel ───
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

// ─── Tab Cleanup ───
chrome.tabs.onRemoved.addListener((tabId) => {
  handlerModules.forEach((mod) => {
    if (typeof mod.__onTabRemoved === 'function') {
      mod.__onTabRemoved(tabId);
    }
  });
});
