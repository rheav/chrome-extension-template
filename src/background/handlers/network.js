/**
 * Network request handlers.
 * Caches intercepted requests per tab, forwards to sidepanel.
 */
const interceptedRequests = new Map();

export const networkHandlers = {
  NETWORK_REQUEST: (message, sender) => {
    const tabId = sender.tab?.id;
    if (!tabId) return;

    const requests = interceptedRequests.get(tabId) || [];
    requests.push({
      ...message.data,
      timestamp: Date.now(),
    });
    interceptedRequests.set(tabId, requests);

    // Forward to sidepanel
    try {
      chrome.runtime.sendMessage({
        type: 'NETWORK_REQUEST_UPDATE',
        data: message.data,
        tabId,
      });
    } catch {}
  },

  GET_NETWORK_REQUESTS: (message) => {
    return interceptedRequests.get(message.tabId) || [];
  },

  CLEAR_NETWORK_REQUESTS: (message) => {
    interceptedRequests.delete(message.tabId);
    return { success: true };
  },

  __onTabRemoved: (tabId) => {
    interceptedRequests.delete(tabId);
  },
};
