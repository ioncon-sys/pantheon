import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    // Offline first: precache the whole app shell, fonts included.
    VitePWA({
      // Prompt: a new version waits for 'Update now' so it never reloads mid-workout.
      registerType: 'prompt',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Pantheon',
        short_name: 'Pantheon',
        description: 'A year of training, one week at a time.',
        theme_color: '#38240f',
        background_color: '#120c07',
        display: 'standalone',
        // Relative, so the app installs and works under any path (GitHub Pages serves it at /pantheon/).
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,jpg,webp,svg}'] },
    }),
  ],
  // Two pages: the app, and the welcome page (welcome.html) that leads into it.
  build: { rollupOptions: { input: { main: 'index.html', welcome: 'welcome.html' } } },
  test: { include: ['tests/**/*.test.ts'] },
});
