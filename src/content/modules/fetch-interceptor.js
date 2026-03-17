/**
 * Fetch Interceptor — Monkey-patches window.fetch in MAIN world
 *
 * Intercepts all fetch() traffic, capturing request and response data.
 * The page receives the original Response object; we read from a clone
 * so the page's .body ReadableStream is never consumed.
 *
 * All callbacks are wrapped in try/catch so interception errors
 * never break the page's own network requests.
 *
 * Usage:
 *   const teardown = interceptFetch({
 *     filter: (url, method) => url.includes('/api/'),
 *     onRequest: (data) => console.log('Request:', data),
 *     onResponse: (data) => console.log('Response:', data),
 *   });
 *
 *   // Later, to restore original fetch:
 *   teardown();
 */

/**
 * Extract the URL string from a fetch input argument.
 * Input can be a string, URL instance, or Request object.
 *
 * @param {string|URL|Request} input
 * @returns {string}
 */
function extractURL(input) {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  if (input instanceof Request) return input.url;
  return String(input);
}

/**
 * Extract the HTTP method from fetch arguments.
 *
 * @param {string|URL|Request} input
 * @param {RequestInit} init
 * @returns {string}
 */
function extractMethod(input, init) {
  if (init && init.method) return init.method.toUpperCase();
  if (input instanceof Request) return input.method.toUpperCase();
  return 'GET';
}

/**
 * Convert a Headers instance (or plain object/array) to a plain { key: value } object.
 *
 * @param {Headers|Object|Array} headers
 * @returns {{ [key: string]: string }}
 */
function headersToObject(headers) {
  if (!headers) return {};
  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }
  if (typeof headers === 'object') {
    return { ...headers };
  }
  return {};
}

/**
 * Extract the request body from fetch arguments.
 *
 * @param {string|URL|Request} input
 * @param {RequestInit} init
 * @returns {*}
 */
function extractBody(input, init) {
  if (init && init.body !== undefined) return init.body;
  if (input instanceof Request) {
    // Request.body is a ReadableStream — we can't clone it easily here,
    // so return null for Request objects without an init body
    return null;
  }
  return null;
}

/**
 * Extract request headers from fetch arguments.
 *
 * @param {string|URL|Request} input
 * @param {RequestInit} init
 * @returns {{ [key: string]: string }}
 */
function extractHeaders(input, init) {
  if (init && init.headers) return headersToObject(init.headers);
  if (input instanceof Request) return headersToObject(input.headers);
  return {};
}

/**
 * Intercept fetch() calls in MAIN world.
 *
 * @param {Object} options
 * @param {Function} options.onRequest - Called with { url, method, headers, body }
 * @param {Function} options.onResponse - Called with { url, method, status, headers, body, duration, rawResponse }
 * @param {Function} options.filter - (url, method) => boolean, only intercept if returns true
 * @returns {Function} teardown - Restores original window.fetch
 */
export function interceptFetch({ onRequest, onResponse, filter }) {
  const originalFetch = window.fetch;

  window.fetch = async function (input, init = {}) {
    const url = extractURL(input);
    const method = extractMethod(input, init);

    // Run filter — if it returns false, call original fetch without interception
    try {
      if (filter && !filter(url, method)) {
        return originalFetch.call(window, input, init);
      }
    } catch (err) {
      console.error('[fetch-interceptor] Error in filter:', err);
      return originalFetch.call(window, input, init);
    }

    // Fire onRequest callback
    try {
      if (onRequest) {
        onRequest({
          url,
          method,
          headers: extractHeaders(input, init),
          body: extractBody(input, init),
        });
      }
    } catch (err) {
      console.error('[fetch-interceptor] Error in onRequest callback:', err);
    }

    // Record start time
    const startTime = performance.now();

    // Call the real fetch
    const response = await originalFetch.call(window, input, init);

    // Fire onResponse callback
    try {
      if (onResponse) {
        const duration = Math.round((performance.now() - startTime) * 100) / 100;

        // Clone the response — page gets the original, we read the clone
        const clone = response.clone();

        // Try to read the body as text. For binary responses this may fail.
        let responseBody = null;
        let rawResponse = null;
        try {
          responseBody = await clone.text();
        } catch (_) {
          // Body reading failed (e.g., binary stream) — provide the clone as fallback
          rawResponse = clone;
        }

        // Convert response headers to plain object
        const responseHeaders = headersToObject(response.headers);

        onResponse({
          url,
          method,
          status: response.status,
          headers: responseHeaders,
          body: responseBody,
          duration,
          rawResponse,
        });
      }
    } catch (err) {
      console.error('[fetch-interceptor] Error in onResponse callback:', err);
    }

    // Return the ORIGINAL response to the page
    return response;
  };

  /**
   * Teardown — restores original window.fetch.
   */
  return function teardown() {
    window.fetch = originalFetch;
  };
}
