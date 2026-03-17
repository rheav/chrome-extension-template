/**
 * DOM Observer — MutationObserver wrapper with quality-of-life features
 *
 * Provides a higher-level API over MutationObserver with:
 *   - CSS selector filtering for added/removed nodes
 *   - Separate onAdded / onRemoved / onChanged callbacks
 *   - Pause/resume without disconnecting
 *   - Reconnect after disconnect
 *   - String or Element target resolution
 *
 * All callbacks are wrapped in try/catch to prevent observation errors
 * from breaking the page.
 *
 * Usage:
 *   const observer = observeDOM({
 *     target: '#feed',
 *     selector: '.post',
 *     onAdded: (posts) => console.log('New posts:', posts.length),
 *     onRemoved: (posts) => console.log('Removed posts:', posts.length),
 *   });
 *
 *   observer.pause();   // Temporarily ignore mutations
 *   observer.resume();  // Resume processing
 *   observer.disconnect(); // Stop observing
 *   observer.reconnect();  // Start again with same config
 */

/**
 * Resolve a target argument to a DOM Element.
 *
 * @param {Element|string|undefined} target - Element, CSS selector, or undefined
 * @returns {Element}
 */
function resolveTarget(target) {
  if (!target) return document.body;
  if (typeof target === 'string') return document.querySelector(target) || document.body;
  return target;
}

/**
 * Filter an array of Nodes to Elements, optionally matching a CSS selector.
 *
 * @param {NodeList|Node[]} nodes
 * @param {string|undefined} selector
 * @returns {Element[]}
 */
function filterNodes(nodes, selector) {
  const elements = [];
  for (const node of nodes) {
    // Only process Element nodes (nodeType 1)
    if (node.nodeType !== Node.ELEMENT_NODE) continue;

    if (selector) {
      // Check if the element itself matches
      if (node.matches(selector)) {
        elements.push(node);
      }
      // Also check descendants — a mutation may add a container
      // whose children match the selector
      const descendants = node.querySelectorAll(selector);
      for (const desc of descendants) {
        elements.push(desc);
      }
    } else {
      elements.push(node);
    }
  }
  return elements;
}

/**
 * Create a MutationObserver with quality-of-life features.
 *
 * @param {Object} options
 * @param {Element|string} [options.target] - Element or CSS selector (defaults to document.body)
 * @param {string} [options.selector] - Optional CSS selector filter for added/removed nodes
 * @param {Function} [options.onAdded] - Called with Element[] when matching nodes are added
 * @param {Function} [options.onRemoved] - Called with Element[] when matching nodes are removed
 * @param {Function} [options.onChanged] - Called with MutationRecord[] for attribute/characterData changes
 * @param {MutationObserverInit} [options.options] - Override default MutationObserverInit config
 * @returns {{ disconnect: Function, reconnect: Function, pause: Function, resume: Function }}
 */
export function observeDOM({ target, selector, onAdded, onRemoved, onChanged, options }) {
  let _paused = false;
  let _observer = null;

  // Resolve the target element
  const _targetEl = resolveTarget(target);

  // Default MutationObserver configuration
  const _config = options || {
    childList: true,
    subtree: true,
    attributes: true,
  };

  /**
   * MutationObserver callback — processes mutations and dispatches
   * to the appropriate user-provided callbacks.
   *
   * @param {MutationRecord[]} mutations
   */
  function handleMutations(mutations) {
    // When paused, silently drop all mutations
    if (_paused) return;

    const addedElements = [];
    const removedElements = [];
    const changedMutations = [];

    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        // Collect added nodes
        if (mutation.addedNodes.length > 0) {
          const filtered = filterNodes(mutation.addedNodes, selector);
          addedElements.push(...filtered);
        }

        // Collect removed nodes
        if (mutation.removedNodes.length > 0) {
          const filtered = filterNodes(mutation.removedNodes, selector);
          removedElements.push(...filtered);
        }
      } else if (mutation.type === 'attributes' || mutation.type === 'characterData') {
        changedMutations.push(mutation);
      }
    }

    // Dispatch onAdded
    if (onAdded && addedElements.length > 0) {
      try {
        onAdded(addedElements);
      } catch (err) {
        console.error('[dom-observer] Error in onAdded callback:', err);
      }
    }

    // Dispatch onRemoved
    if (onRemoved && removedElements.length > 0) {
      try {
        onRemoved(removedElements);
      } catch (err) {
        console.error('[dom-observer] Error in onRemoved callback:', err);
      }
    }

    // Dispatch onChanged (attribute and characterData mutations)
    if (onChanged && changedMutations.length > 0) {
      try {
        onChanged(changedMutations);
      } catch (err) {
        console.error('[dom-observer] Error in onChanged callback:', err);
      }
    }
  }

  /**
   * Start observing with the configured target and options.
   */
  function startObserver() {
    _observer = new MutationObserver(handleMutations);
    _observer.observe(_targetEl, _config);
  }

  // Start immediately
  startObserver();

  return {
    /** Stop observing and release the MutationObserver. */
    disconnect() {
      if (_observer) {
        _observer.disconnect();
        _observer = null;
      }
    },

    /** Re-create the observer with the same configuration after a disconnect. */
    reconnect() {
      // Disconnect any existing observer first
      if (_observer) {
        _observer.disconnect();
        _observer = null;
      }
      startObserver();
    },

    /** Pause processing — mutations are silently dropped while paused. */
    pause() {
      _paused = true;
    },

    /** Resume processing mutations. */
    resume() {
      _paused = false;
    },
  };
}
