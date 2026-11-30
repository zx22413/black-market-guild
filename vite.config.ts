import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // The game, and the private /stats dashboard (src/stats, docs/online/public-launch-plan.md §4.4).
  build: {
    rollupOptions: {
      input: { main: 'index.html', stats: 'stats.html' },
      // The `-r2` in every built file's name: on 2026-11-30 a cache rule let browsers keep a wrong
      // answer under the old names for a year (public/_headers). New names send them to files they
      // have never asked for. Raise the number if built files must be renamed for everyone again.
      output: {
        entryFileNames: 'assets/[name]-[hash]-r2.js',
        chunkFileNames: 'assets/[name]-[hash]-r2.js',
        assetFileNames: 'assets/[name]-[hash]-r2[extname]',
      },
    },
  },
  // Online rooms live in the Worker (`npm run server:dev`, port 8787); the dev server forwards to it.
  server: {
    proxy: {
      '/api': { target: 'http://localhost:8787', ws: true },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      include: ['src/game/**/*.ts', 'src/bots/**/*.ts', 'src/match/**/*.ts', 'src/proto/**/*.ts', 'src/v07/**/*.ts', 'src/i18n/**/*.ts'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
