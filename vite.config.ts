import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// على GitHub Pages يكون المسار /<اسم-المستودع>/ ويُمرَّر عبر BASE_PATH في سير العمل
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'img/*.jpg'],
      manifest: {
        name: 'تماريني',
        short_name: 'تماريني',
        description: 'برنامج تماريني في النادي',
        lang: 'ar',
        dir: 'rtl',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#1E5AA8',
        background_color: '#0E1726',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
        ],
      },
      workbox: {
        // كل الصفحات والخطوط والصور مخزّنة مسبقاً ليعمل التطبيق بلا إنترنت
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2,webmanifest}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        // تطبيقا التلفاز (/tv/) واقرأ وارتقِ (/iqra/) لكلٍّ منهما عامل خدمة خاص به
        navigateFallbackDenylist: [/\/tv\//, /\/iqra\//],
        globIgnores: ['tv/**', 'iqra/**'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
