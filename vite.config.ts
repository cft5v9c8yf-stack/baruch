import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// One file for testing on the phone (scripts/single.mjs packs it): relative paths,
// everything in one chunk.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { assetsInlineLimit: 0, rollupOptions: { output: { inlineDynamicImports: true } } },
  test: { environment: 'jsdom', setupFiles: ['src/test-setup.ts'] },
});
