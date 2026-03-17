/**
 * XHR Interceptor — Monkey-patches XMLHttpRequest in MAIN world
 *
 * Intercepts all XHR traffic, capturing request and response data.
 * Uses prototype patching (more reliable than subclassing) and stores
 * per-instance metadata via a Symbol to avoid collisions.
 *
 * All callbacks are wrapped in try/catch so interception errors
 * never break the page's own network requests.
 *
 * Usage:
 *   const teardown = interceptXHR({
 *     filter: (url, method) => url.includes('/api/'),
 *     onRequest: (data) => console.log('Request:', data),
 *     onResponse: (data) => console.log('Response:', data),
 *   });
 *
 *   // Later, to restore original XHR:
 *   teardown();
 */

/** @type {symbol} Private key for storing interceptor metadata on XHR instances */
const META = Symbol('__xhr_interceptor__');

/**
 * Parse the raw string from getAllResponseHeaders() into a plain object.
 *
 * @param {string} rawHeaders - Raw header string from XMLHttpRequest
 * @returns {{ [key: string]: string }}
 */
function parseResponseHeaders(rawHeaders) {
  const headers = {};
  if (!rawHeaders) return headers;

  const lines = rawHeaders.trim().split(/[\r\n]+/);
  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.substring(0, idx).trim().toLowerCase();
    const value = line.substring(idx + 1).trim();
    headers[key] = value;
  }
  return headers;
}

/**
 * Intercept XMLHttpRequest calls in MAIN world.
 *
 * @param {Object} options
 * @param {Function} options.onRequest - Called with { url, method, headers, body }
 * @param {Function} options.onResponse - Called with { url, method, status, headers, body, duration }
 * @param {Function} options.filter - (url, method) => boolean, only intercept if returns true
 * @returns {Function} teardown - Restores original XHR prototype methods
 */
export function interceptXHR({ onRequest, onResponse, filter }) {
  const XHRProto = XMLHttpRequest.prototype;

  // Save originals
  const origOpen = XHRProto.open;
  const origSend = XHRProto.send;
  const origSetRequestHeader = XHRProto.setRequestHeader;

  /**
   * Patched open() — captures URL and method on the instance.
   */
  XHRProto.open = function (method, url, ...rest) {
    this[META] = {
      method: (method || 'GET').toUpperCase(),
      url: typeof url === 'string' ? url : String(url),
      headers: {},
      startTime: null,
      intercepted: false,
    };

    return origOpen.call(this, method, url, ...rest);
  };

  /**
   * Patched setRequestHeader() — accumulates request headers.
   */
  XHRProto.setRequestHeader = function (name, value) {
    if (this[META]) {
      this[META].headers[name.toLowerCase()] = value;
    }
    return origSetRequestHeader.call(this, name, value);
  };

  /**
   * Patched send() — runs filter, fires onRequest, attaches response listener.
   */
  XHRProto.send = function (body) {
    const meta = this[META];

    // If no metadata (open wasn't called through our patch), skip interception
    if (!meta) {
      return origSend.call(this, body);
    }

    // Run filter — if it returns false, skip interception entirely
    try {
      if (filter && !filter(meta.url, meta.method)) {
        return origSend.call(this, body);
      }
    } catch (err) {
      console.error('[xhr-interceptor] Error in filter:', err);
      return origSend.call(this, body);
    }

    meta.intercepted = true;
    meta.startTime = performance.now();

    // Fire onRequest callback
    try {
      if (onRequest) {
        onRequest({
          url: meta.url,
          method: meta.method,
          headers: { ...meta.headers },
          body: body ?? null,
        });
      }
    } catch (err) {
      console.error('[xhr-interceptor] Error in onRequest callback:', err);
    }

    // Attach response listener
    this.addEventListener('loadend', function onLoadEnd() {
      // Remove self to avoid leaks on reuse
      this.removeEventListener('loadend', onLoadEnd);

      if (!meta.intercepted) return;

      try {
        if (onResponse) {
          const duration = performance.now() - meta.startTime;

          // Safely read responseText
          let responseBody = null;
          try {
            responseBody = this.responseText;
          } catch (_) {
            // responseText throws for non-text responseTypes (arraybuffer, blob)
          }

          onResponse({
            url: meta.url,
            method: meta.method,
            status: this.status,
            headers: parseResponseHeaders(this.getAllResponseHeaders()),
            body: responseBody,
            duration: Math.round(duration * 100) / 100,
          });
        }
      } catch (err) {
        console.error('[xhr-interceptor] Error in onResponse callback:', err);
      }
    });

    return origSend.call(this, body);
  };

  /**
   * Teardown — restores original XHR prototype methods.
   */
  return function teardown() {
    XHRProto.open = origOpen;
    XHRProto.send = origSend;
    XHRProto.setRequestHeader = origSetRequestHeader;
  };
}
