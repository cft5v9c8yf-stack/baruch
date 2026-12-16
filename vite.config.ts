import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// The app is served from the root; BASE_PATH=/pfad/ builds it for a sub-path.
const base = process.env.BASE_PATH ?? '/';
// The preview under vorschau/ (as in Henoch): own name, own database, own settings, see src/preview.ts.
const preview = process.env.PREVIEW === '1';

// Two builds:
// - the app (npm run build): installable, works without internet, a new version waits until you choose it;
// - one file for testing as a Claude artifact (npm run build:test, mode "single"): relative paths,
//   everything in one chunk, no service worker; scripts/single.mjs packs it.
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  // Without the PWA plugin (one file, tests), the update hook resolves to a stub that does nothing.
  const noWorker = single || mode === 'test';
  return {
    // The one file for the artifact and the preview (own database) come with sample data (src/muster.ts); the app never.
    define: { __PREVIEW__: JSON.stringify(preview), __MUSTER__: JSON.stringify(single || preview) },
    resolve: noWorker ? { alias: { 'virtual:pwa-register/react': '/src/pwaRegisterStub.ts' } } : undefined,
    base: single ? './' : base,
    build: single
      ? { outDir: 'dist-single', assetsInlineLimit: 0, rollupOptions: { output: { inlineDynamicImports: true } } }
      : undefined,
    plugins: [
      react(),
      // On the home screen the preview is called "Vorschau", so it is not mistaken for the app.
      preview && {
        name: 'preview-title',
        transformIndexHtml: (html: string) =>
          html
            .replace('<meta name="apple-mobile-web-app-title" content="Schreiber" />', '<meta name="apple-mobile-web-app-title" content="Vorschau" />')
            .replace('<title>Schreiber</title>', '<title>Schreiber Vorschau</title>')
            .replace("getItem('hl:theme')", "getItem('hl:vorschau:theme')"),
      },
      !noWorker &&
        VitePWA({
          // A new version waits until you choose to update: never a reload while you write.
          registerType: 'prompt',
          injectRegister: false,
          includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon-64.png'],
          manifest: {
            id: base,
            name: preview ? 'Schreiber Vorschau' : 'Schreiber',
            short_name: preview ? 'Vorschau' : 'Schreiber',
            description: 'Erkenntnisse aus Büchern festhalten',
            lang: 'de',
            start_url: base,
            scope: base,
            display: 'standalone',
            orientation: 'any',
            background_color: '#F6F4EF',
            theme_color: '#131A26',
            icons: [
              { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
          },
          workbox: {
            // Everything the app needs ships in the bundle, the fonts included.
            globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
            navigateFallback: `${base}index.html`,
            // The preview under vorschau/ has a service worker of its own; the app's must not answer for it.
            navigateFallbackDenylist: preview ? [] : [new RegExp(`^${base}vorschau/`)],
            cleanupOutdatedCaches: true,
          },
        }),
    ],
    test: { environment: 'jsdom', setupFiles: ['src/test-setup.ts'] },
  };
});
