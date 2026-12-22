import { defineConfig } from 'wxt';
import { alias } from './autoconsent.alias.ts';

export default defineConfig({
  srcDir: 'src',
  // wxt resolves publicDir against the project root
  publicDir: 'public',
  modules: ['@wxt-dev/module-svelte'],
  manifestVersion: 3,
  vite: () => ({ resolve: { alias } }),
  manifest: ({ browser }) => ({
    name: 'Rainy',
    description:
      "Clears cookie pop-ups away. Rejects them when it can, hides them when it can't, and never accepts.",
    permissions: ['storage', 'scripting'],
    host_permissions: ['http://*/*', 'https://*/*'],
    action: { default_title: 'Rainy' },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'rainy@rainy.extension',
              // 128 is the first version that can run scripts in the page's own world
              strict_min_version: '128.0',
              data_collection_permissions: { required: ['none'] },
            },
          },
        }
      : { minimum_chrome_version: '116' }),
  }),
});
