/**
 * ISOLATED World Entry Point
 *
 * This script runs in the extension's isolated context. It has full
 * access to chrome.* APIs (runtime, storage, etc.) but does NOT have
 * access to the page's JS objects (window.fetch, etc.).
 *
 * Responsibilities:
 *   - Initialize the ISOLATED side of the bridge
 *   - Listen for network data forwarded from MAIN world via bridge
 *   - Relay that data to the background service worker via chrome.runtime
 *   - Observe DOM mutations and report them to the background
 */

import { initBridge, onBridgeMessage } from './modules/bridge.js';
import { observeDOM } from './modules/dom-observer.js';

// Initialize the ISOLATED side of the bridge — waits for handshake from MAIN world
const bridge = initBridge('isolated');

// Forward network request data from MAIN world to the background service worker
onBridgeMessage('NETWORK_REQUEST', (data) => {
  chrome.runtime.sendMessage({ type: 'NETWORK_REQUEST', data });
});

// Forward network response data from MAIN world to the background service worker
onBridgeMessage('NETWORK_RESPONSE', (data) => {
  chrome.runtime.sendMessage({ type: 'NETWORK_RESPONSE', data });
});

// Set up DOM observation — report structural changes to the background
const observer = observeDOM({
  onAdded: (elements) => {
    chrome.runtime.sendMessage({
      type: 'DOM_MUTATION',
      data: {
        action: 'added',
        count: elements.length,
        timestamp: Date.now(),
      },
    });
  },
  onRemoved: (elements) => {
    chrome.runtime.sendMessage({
      type: 'DOM_MUTATION',
      data: {
        action: 'removed',
        count: elements.length,
        timestamp: Date.now(),
      },
    });
  },
});
