/**
 * MAIN World Entry Point
 *
 * This script runs in the page's JS context (MAIN world). It has full
 * access to the page's window.fetch, XMLHttpRequest, and other globals,
 * but does NOT have access to chrome.* extension APIs.
 *
 * Responsibilities:
 *   - Initialize the MAIN side of the bridge
 *   - Monkey-patch fetch() and XMLHttpRequest to intercept network traffic
 *   - Forward captured request/response data to the ISOLATED world via bridge
 *
 * The ISOLATED world (isolated-world.js) receives these messages and
 * relays them to the background service worker via chrome.runtime.sendMessage.
 */

import { initBridge, bridgeSend } from './modules/bridge.js';
import { interceptFetch } from './modules/fetch-interceptor.js';
import { interceptXHR } from './modules/xhr-interceptor.js';

(function () {
  // Initialize the MAIN side of the bridge — sends handshake to ISOLATED world
  const bridge = initBridge('main');

  // Start fetch() interceptor — forward captured data via bridge
  const teardownFetch = interceptFetch({
    filter: () => true, // Intercept all by default — configure per project
    onRequest: (data) => {
      bridgeSend('NETWORK_REQUEST', { ...data, source: 'fetch' });
    },
    onResponse: (data) => {
      // Exclude rawResponse (non-cloneable) from bridge messages
      const { rawResponse, ...rest } = data;
      bridgeSend('NETWORK_RESPONSE', { ...rest, source: 'fetch' });
    },
  });

  // Start XMLHttpRequest interceptor — forward captured data via bridge
  const teardownXHR = interceptXHR({
    filter: () => true, // Intercept all by default — configure per project
    onRequest: (data) => {
      bridgeSend('NETWORK_REQUEST', { ...data, source: 'xhr' });
    },
    onResponse: (data) => {
      bridgeSend('NETWORK_RESPONSE', { ...data, source: 'xhr' });
    },
  });
})();
