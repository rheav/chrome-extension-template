/**
 * Storage proxy handlers.
 * Allows content scripts to read/write chrome.storage via messages.
 */
export const storageHandlers = {
  STORAGE_GET: async (message) => {
    return new Promise((resolve) => {
      chrome.storage.local.get(message.key, (result) => {
        resolve(result[message.key] ?? message.defaultValue ?? null);
      });
    });
  },

  STORAGE_SET: async (message) => {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [message.key]: message.value }, () => {
        resolve({ success: true });
      });
    });
  },
};
