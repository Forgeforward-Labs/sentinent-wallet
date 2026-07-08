import { defineManifest } from '@crxjs/vite-plugin';

export default defineManifest(() => ({
  manifest_version: 3,
  name: 'Sentinel Wallet',
  version: '0.0.1',
  action: {
    default_popup: 'index.html',
  },
  side_panel: {
    default_path: 'sidepanel.html',
  },
  background: {
    service_worker: 'src/scripts/background/index.ts',
    type: 'module',
  },
  content_scripts: [
    {
      matches: ['https://*/*', 'http://*/*'],
      js: ['src/scripts/inject.ts'],
      world: 'MAIN',
      run_at: 'document_start',
    },
    {
      matches: ['https://*/*', 'http://*/*'],
      js: ['src/scripts/content.ts'],
      run_at: 'document_start',
    },
  ],
  permissions: ['storage', 'activeTab', 'tabs', 'sidePanel'],
  host_permissions: [
    'https://rpc.bohr.life/*',
    'http://localhost:4000/*',
    'https://backend-production-5557.up.railway.app/*',
  ],
}));
