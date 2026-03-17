/**
 * Element Finder — DOM query utilities
 *
 * A collection of helper functions for finding, waiting for, and
 * inspecting DOM elements. Useful for content scripts that need to
 * locate specific page elements by text content, visibility state,
 * computed styles, or structural position.
 */

/**
 * Find elements matching a CSS selector whose textContent contains (or equals) text.
 *
 * @param {string} selector - CSS selector to query
 * @param {string} text - Text to search for in textContent
 * @param {Object} [options]
 * @param {boolean} [options.exact=false] - If true, textContent must exactly equal text
 * @param {boolean} [options.caseSensitive=true] - If false, comparison is case-insensitive
 * @returns {Element[]} Matching elements
 */
export function findByText(selector, text, options = {}) {
  const { exact = false, caseSensitive = true } = options;

  const elements = Array.from(document.querySelectorAll(selector));
  const searchText = caseSensitive ? text : text.toLowerCase();

  return elements.filter((el) => {
    const content = caseSensitive
      ? el.textContent
      : el.textContent.toLowerCase();

    if (exact) {
      return content.trim() === searchText;
    }
    return content.includes(searchText);
  });
}

/**
 * Find hidden elements within a root.
 *
 * An element is considered hidden if any of the following are true:
 *   - display: none
 *   - visibility: hidden
 *   - opacity: 0
 *   - Positioned far off-screen (left < -9999px)
 *
 * @param {Element} [root=document.body] - Root element to search within
 * @returns {Element[]} Hidden elements
 */
export function findHidden(root = document.body) {
  const hidden = [];
  const descendants = root.querySelectorAll('*');

  for (const el of descendants) {
    try {
      const style = window.getComputedStyle(el);

      const isDisplayNone = style.display === 'none';
      const isVisibilityHidden = style.visibility === 'hidden';
      const isOpacityZero = parseFloat(style.opacity) === 0;

      // Check for off-screen positioning
      let isOffScreen = false;
      try {
        const rect = el.getBoundingClientRect();
        isOffScreen = rect.left < -9999;
      } catch (_) {
        // getBoundingClientRect can throw in rare edge cases
      }

      if (isDisplayNone || isVisibilityHidden || isOpacityZero || isOffScreen) {
        hidden.push(el);
      }
    } catch (_) {
      // getComputedStyle may throw for detached elements — skip
    }
  }

  return hidden;
}

/**
 * Wait for an element matching a CSS selector to appear in the DOM.
 *
 * Checks immediately, then falls back to a MutationObserver. Resolves
 * with the first matching element, or rejects after the timeout.
 *
 * @param {string} selector - CSS selector to wait for
 * @param {number} [timeout=10000] - Maximum wait time in milliseconds
 * @returns {Promise<Element>} The matched element
 */
export function waitForElement(selector, timeout = 10000) {
  return new Promise((resolve, reject) => {
    // Check immediately — the element might already exist
    const existing = document.querySelector(selector);
    if (existing) {
      resolve(existing);
      return;
    }

    let observer = null;
    let timer = null;

    /** Clean up observer and timer */
    function cleanup() {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    // Set up timeout
    timer = setTimeout(() => {
      cleanup();
      reject(new Error(`waitForElement("${selector}") timed out after ${timeout}ms`));
    }, timeout);

    // Observe the DOM for additions
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;

          // Check the added node itself
          if (node.matches(selector)) {
            cleanup();
            resolve(node);
            return;
          }

          // Check descendants of the added node
          const descendant = node.querySelector(selector);
          if (descendant) {
            cleanup();
            resolve(descendant);
            return;
          }
        }
      }

      // Also check the full document — attribute changes could make
      // an existing element match the selector
      const found = document.querySelector(selector);
      if (found) {
        cleanup();
        resolve(found);
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  });
}

/**
 * Get computed styles for specific CSS properties on an element.
 *
 * @param {Element} el - Target element
 * @param {string[]} props - CSS property names (e.g., ['display', 'color', 'font-size'])
 * @returns {{ [prop: string]: string }} Map of property names to computed values
 */
export function getComputedStyles(el, props) {
  const computed = window.getComputedStyle(el);
  return Object.fromEntries(
    props.map((p) => [p, computed.getPropertyValue(p)])
  );
}

/**
 * Build a tree structure from DOM elements.
 *
 * Returns a lightweight representation of the DOM subtree, useful for
 * logging or sending structural information over the bridge.
 *
 * @param {Element} [root=document.body] - Root element
 * @param {number} [depth=3] - Maximum depth to traverse
 * @returns {ElementNode} Tree node: { tag, id, classes, children, attributes, textContent }
 *
 * @typedef {Object} ElementNode
 * @property {string} tag - Tag name (lowercase)
 * @property {string} id - Element id (empty string if none)
 * @property {string[]} classes - Array of CSS class names
 * @property {ElementNode[]} children - Child element nodes
 * @property {{ [name: string]: string }} attributes - All attributes as key-value pairs
 * @property {string|null} textContent - Text content for leaf nodes only (truncated to 100 chars)
 */
export function getElementTree(root = document.body, depth = 3) {
  /**
   * Recursively build a tree node.
   *
   * @param {Element} el
   * @param {number} currentDepth
   * @returns {ElementNode}
   */
  function buildNode(el, currentDepth) {
    const childElements = Array.from(el.children);

    // Collect attributes
    const attributes = {};
    for (const attr of el.attributes) {
      attributes[attr.name] = attr.value;
    }

    // Only include textContent for leaf nodes (no child elements)
    let textContent = null;
    if (childElements.length === 0 && el.textContent) {
      const trimmed = el.textContent.trim();
      textContent = trimmed.length > 100 ? trimmed.substring(0, 100) + '...' : trimmed;
    }

    // Build children if within depth limit
    const children =
      currentDepth < depth
        ? childElements.map((child) => buildNode(child, currentDepth + 1))
        : [];

    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || '',
      classes: Array.from(el.classList),
      children,
      attributes,
      textContent,
    };
  }

  return buildNode(root, 0);
}

/**
 * Depth-first DOM traversal with optional filtering.
 *
 * If the filter function returns false for an element, that element
 * AND its entire subtree are skipped.
 *
 * @param {Element} root - Starting element
 * @param {Function} callback - Called with each visited Element
 * @param {Function} [filter] - (el: Element) => boolean, skip element and subtree if false
 * @returns {void}
 */
export function walkDOM(root, callback, filter) {
  if (!root || root.nodeType !== Node.ELEMENT_NODE) return;

  // Check filter — if it returns false, skip this element and its subtree
  if (filter) {
    try {
      if (!filter(root)) return;
    } catch (err) {
      console.error('[element-finder] Error in walkDOM filter:', err);
      return;
    }
  }

  // Visit this element
  try {
    callback(root);
  } catch (err) {
    console.error('[element-finder] Error in walkDOM callback:', err);
  }

  // Recurse into child elements
  const children = root.children;
  for (let i = 0; i < children.length; i++) {
    walkDOM(children[i], callback, filter);
  }
}
