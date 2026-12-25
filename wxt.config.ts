import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';
import { alias } from './config/autoconsent.ts';

export default defineConfig({
  srcDir: 'src',
  // wxt resolves publicDir against the project root
  publicDir: 'public',
  modules: ['@wxt-dev/module-svelte'],
  manifestVersion: 3,
  vite: () => ({ plugins: [tailwindcss()], resolve: { alias } }),
  manifest: ({ browser }) => ({
    name: 'Rainy',
    description:
      "Clears cookie pop-ups away. Rejects them when it can, hides them when it can't, and never accepts.",
    permissions: ['storage', 'scripting'],
    host_permissions: ['http://*/*', 'https://*/*'],
    // one Rainy for normal and private windows; what's done in private ones is kept apart in src/shared/settings.ts
    incognito: 'spanning',
    action: { default_title: 'Rainy' },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'rainy@rainy.extension',
              // the first version that shows people the data collection answer below
              strict_min_version: '140.0',
              data_collection_permissions: { required: ['none'] },
            },
          },
        }
      : { minimum_chrome_version: '120' }),
  }),
});
