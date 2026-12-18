import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

// تطبيق «اقرأ وارتقِ» يُبنى داخل dist/iqra بجوار تطبيق تماريني
const root = fileURLToPath(new URL('.', import.meta.url));
const base = (process.env.BASE_PATH || '/') + 'iqra/';

export default defineConfig({
  root,
  base,
  build: { outDir: '../dist/iqra', emptyOutDir: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'اقرأ وارتقِ – قصص القراءة',
        short_name: 'اقرأ وارتقِ',
        description: 'تعليم القراءة العربية للأطفال من 6 إلى 8 سنوات بالقصص المصورة والصوت',
        lang: 'ar',
        dir: 'rtl',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#FFB627',
        background_color: '#FFF8E7',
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
            // التسجيلات الصوتية تُخزَّن عند أول تشغيل لتعمل بعدها بلا إنترنت
            urlPattern: ({ url }) => url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3'),
            handler: 'CacheFirst',
            options: { cacheName: 'iqra-audio', expiration: { maxEntries: 3000 }, rangeRequests: true },
          },
        ],
      },
    }),
  ],
});
