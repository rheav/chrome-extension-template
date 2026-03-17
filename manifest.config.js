import { defineManifest } from '@crxjs/vite-plugin';

export default defineManifest({
  manifest_version: 3,
  name: '__MSG_extension_name__',
  description: '__MSG_extension_description__',
  version: '1.0.0',
  default_locale: 'en',

  permissions: ['sidePanel', 'scripting', 'activeTab', 'tabs', 'storage'],

  // Optional permissions — uncomment as needed per project:
  // permissions: ['webRequest', 'downloads', 'offscreen', 'contextMenus', 'alarms'],
  // host_permissions: ['<all_urls>'],

  action: {
    default_title: 'Open Side Panel',
    default_icon: {
      16: 'icons/icon16.png',
      32: 'icons/icon32.png',
      48: 'icons/icon48.png',
      128: 'icons/icon128.png',
    },
  },

  icons: {
    16: 'icons/icon16.png',
    32: 'icons/icon32.png',
    48: 'icons/icon48.png',
    128: 'icons/icon128.png',
  },

  side_panel: {
    default_path: 'src/sidepanel/index.html',
  },

  background: {
    service_worker: 'src/background/index.js',
    type: 'module',
  },

  content_scripts: [
    {
      // MAIN world — network interception (fetch/XHR monkey-patching)
      // Replace matches with your target site(s)
      matches: ['https://example.com/*'],
      js: ['src/content/main-world.js'],
      world: 'MAIN',
      run_at: 'document_start',
    },
    {
      // ISOLATED world — DOM reading + bridge to background
      // Replace matches with your target site(s)
      matches: ['https://example.com/*'],
      js: ['src/content/isolated-world.js'],
      run_at: 'document_idle',
    },
  ],

  web_accessible_resources: [
    {
      resources: ['_locales/*', 'icons/*'],
      matches: ['<all_urls>'],
    },
  ],

  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'self'",
  },
});
