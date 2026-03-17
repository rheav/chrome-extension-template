/**
 * Feature Flags — Build-time toggles
 *
 * These values are injected as compile-time constants by Vite's `define` option.
 * When a flag is false, Vite dead-code eliminates all code behind it.
 *
 * Usage in code:
 *   if (__DEBUG_MODE__) logger.verbose('...');
 *   if (__ENABLE_ANALYTICS__) trackEvent('...');
 *
 * To add a new flag:
 *   1. Add it here
 *   2. Add the __FLAG_NAME__ define in vite.config.js
 *   3. Add the global in eslint.config.js
 */
export const FLAGS = {
  ENABLE_ANALYTICS: false,
  ENABLE_NETWORK_TAB: true,
  ENABLE_DOM_TAB: true,
  DEBUG_MODE: false,
};
