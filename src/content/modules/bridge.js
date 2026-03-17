/**
 * Bridge Module — MAIN <-> ISOLATED world communication
 *
 * Content scripts run in two worlds:
 *   MAIN world:     access to page's window (fetch, XHR, etc.)
 *   ISOLATED world:  access to chrome.* APIs
 *
 * This bridge uses window.postMessage with a nonce-based handshake
 * to securely relay messages between the two worlds.
 *
 * Usage:
 *   // In MAIN world entry point:
 *   const bridge = initBridge('main');
 *
 *   // In ISOLATED world entry point:
 *   const bridge = initBridge('isolated');
 *
 *   // Then use bridgeSend / onBridgeMessage from either side.
 */

const NAMESPACE = '__ext_bridge__';

/** @type {string|null} Shared nonce for message validation */
let _nonce = null;

/** @type {'main'|'isolated'|null} Role set during initBridge */
let _role = null;

/** @type {Map<string, Set<Function>>} Registered message listeners by type */
let _listeners = new Map();

/**
 * Initialize the bridge. Call once per world.
 *
 * In the MAIN world, this generates a cryptographic nonce and sends a
 * handshake message to the ISOLATED world. The ISOLATED world captures
 * the nonce from the handshake so both sides can validate future messages.
 *
 * @param {'main'|'isolated'} role - Which world is initializing
 * @returns {{ teardown: () => void }} Cleanup handle
 */
export function initBridge(role) {
  _role = role;

  if (role === 'main') {
    // Generate a random nonce for this session
    _nonce = crypto.getRandomValues(new Uint32Array(1))[0].toString(36);

    // Send handshake so the isolated world can capture the nonce
    window.postMessage(
      {
        [NAMESPACE]: true,
        type: '__HANDSHAKE__',
        nonce: _nonce,
        direction: 'to-isolated',
      },
      '*'
    );
  }

  // Listen for messages from the other world
  const handler = (event) => {
    // Only accept messages from the same window
    if (event.source !== window) return;

    const msg = event.data;
    if (!msg || !msg[NAMESPACE]) return;

    // ISOLATED world: capture nonce from the MAIN world handshake
    if (
      role === 'isolated' &&
      msg.type === '__HANDSHAKE__' &&
      msg.direction === 'to-isolated'
    ) {
      _nonce = msg.nonce;
      return;
    }

    // Validate nonce — reject messages without a matching nonce
    if (msg.nonce !== _nonce) return;

    // Validate direction — only accept messages addressed to this world
    const expectedDirection = role === 'main' ? 'to-main' : 'to-isolated';
    if (msg.direction !== expectedDirection) return;

    // Dispatch to registered listeners
    const callbacks = _listeners.get(msg.type);
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb(msg.data);
        } catch (err) {
          console.error(`[bridge] Error in listener for "${msg.type}":`, err);
        }
      });
    }
  };

  window.addEventListener('message', handler);

  return {
    /** Remove the message listener and clear all state */
    teardown: () => {
      window.removeEventListener('message', handler);
      _listeners.clear();
      _nonce = null;
      _role = null;
    },
  };
}

/**
 * Send a message to the other world.
 *
 * Direction is determined by the role set during initBridge:
 *   - MAIN world sends with direction 'to-isolated'
 *   - ISOLATED world sends with direction 'to-main'
 *
 * @param {string} type - Message type identifier
 * @param {*} data - Payload (must be structured-cloneable)
 */
export function bridgeSend(type, data) {
  if (!_role) {
    console.error('[bridge] Cannot send — bridge not initialized. Call initBridge() first.');
    return;
  }

  const direction = _role === 'main' ? 'to-isolated' : 'to-main';

  window.postMessage(
    {
      [NAMESPACE]: true,
      type,
      data,
      nonce: _nonce,
      direction,
    },
    '*'
  );
}

/**
 * Register a listener for a specific message type.
 *
 * @param {string} type - Message type to listen for
 * @param {Function} callback - Called with the message data payload
 * @returns {Function} Unsubscribe function — call to remove this specific listener
 */
export function onBridgeMessage(type, callback) {
  if (!_listeners.has(type)) {
    _listeners.set(type, new Set());
  }
  _listeners.get(type).add(callback);

  // Return unsubscribe function
  return () => {
    const callbacks = _listeners.get(type);
    if (callbacks) {
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        _listeners.delete(type);
      }
    }
  };
}

/**
 * Remove all listeners for a given message type.
 *
 * @param {string} type - Message type whose listeners should be removed
 */
export function removeBridgeListener(type) {
  _listeners.delete(type);
}
