import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const fixtures = mode === 'fixture' && !process.env.VERCEL;
  const outDir = fixtures ? 'dist-fixture' : 'dist';
  return {
    define: { __RELOOP_FIXTURES__: JSON.stringify(fixtures) },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['apple-touch-icon.png', 'icon.svg'],
        manifest: {
          id: '/',
          name: 'ReLoop — Waste Less. Live Better.',
          short_name: 'ReLoop',
          description:
            'Circular economy platform for Jabalpur connecting citizens, collectors, repair technicians, NGOs, and recyclers.',
          theme_color: '#163D2B',
          background_color: '#F7F6EF',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          globPatterns: ['**/*.{js,css,html,png,svg,webp,woff2}'],
          globIgnores: ['**/vendor-firebase-*.js', '**/vendor-leaflet-*.js', '**/noto-sans-devanagari-*.woff2', '**/reuse-1200.webp', '**/reuse-860.webp'],
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/(assets|photos)\//.test(url.pathname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'reloop-public-assets-v3',
                expiration: { maxEntries: 60, maxAgeSeconds: 30 * 24 * 60 * 60 },
                cacheableResponse: { statuses: [200] },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
      ...(fixtures ? [{
        name: 'copy-test-photos',
        apply: 'build' as const,
        writeBundle() {
          fs.cpSync(path.resolve(import.meta.dirname, 'tests/fixtures/photos'),
            path.resolve(import.meta.dirname, outDir, 'photos'), { recursive: true });
        },
      }] : []),
    ],
    build: {
      outDir,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/firebase')) return 'vendor-firebase';
            if (id.includes('node_modules/leaflet')) return 'vendor-leaflet';
            if (
              id.includes('node_modules/react') ||
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react-router')
            ) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
