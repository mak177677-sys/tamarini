import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

// تطبيق التلفاز يُبنى داخل dist/tv بجوار تطبيق تماريني
const root = fileURLToPath(new URL('.', import.meta.url));
const base = (process.env.BASE_PATH || '/') + 'tv/';

export default defineConfig({
  root,
  base,
  build: { outDir: '../dist/tv', emptyOutDir: true, chunkSizeWarningLimit: 700 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'تلفاز العالم',
        short_name: 'تلفاز',
        description: 'قنوات البث المباشر المجانية من كل دول العالم',
        lang: 'ar',
        dir: 'rtl',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#0B0F1A',
        background_color: '#0B0F1A',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // قاعدة بيانات القنوات: تُعرض النسخة المخزّنة فوراً وتُحدَّث في الخلفية
            urlPattern: /^https:\/\/iptv-org\.github\.io\/api\/.*\.json$/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'iptv-api', expiration: { maxAgeSeconds: 7 * 24 * 3600 } },
          },
        ],
      },
    }),
  ],
});
