/**
 * DOM data handlers.
 * Caches DOM tree data per tab, forwards mutations to sidepanel.
 */
const domData = new Map();

export const domHandlers = {
  DOM_DATA: (message, sender) => {
    const tabId = sender.tab?.id;
    if (!tabId) return;

    domData.set(tabId, message.data);

    try {
      chrome.runtime.sendMessage({
        type: 'DOM_DATA_UPDATE',
        data: message.data,
        tabId,
      });
    } catch {}
  },

  GET_DOM_TREE: (message) => {
    return domData.get(message.tabId) || null;
  },

  DOM_MUTATION: (message, sender) => {
    const tabId = sender.tab?.id;
    try {
      chrome.runtime.sendMessage({
        type: 'DOM_MUTATION',
        data: message.data,
        tabId,
      });
    } catch {}
  },

  __onTabRemoved: (tabId) => {
    domData.delete(tabId);
  },
};
