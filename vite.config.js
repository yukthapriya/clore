import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'fs'
import path from 'path'

// BASE_PATH lets the same build run at the domain root (Render / self-host)
// or under a sub-path (GitHub Pages: /clore/).
const base = process.env.BASE_PATH || '/'

// Static hosts (GitHub Pages) serve 404.html for deep links such as /clore/wardrobe.
// It stashes the path and bounces to the app root; main.jsx restores it.
const spaFallback = () => ({
  name: 'spa-404-fallback',
  apply: 'build',
  writeBundle(opts) {
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Cloré</title><script>
sessionStorage.setItem('clore:redirect', location.pathname + location.search + location.hash);
location.replace(${JSON.stringify(base)});
</script></head><body></body></html>`
    fs.writeFileSync(path.join(opts.dir, '404.html'), html)
  },
})

export default defineConfig({
  base,
  plugins: [
    react(),
    spaFallback(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Cloré — AI Personal Stylist',
        short_name: 'Cloré',
        description: 'Outfits from your own wardrobe, purchase checks and virtual try-on.',
        theme_color: '#F7F4EF',
        background_color: '#F7F4EF',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          { urlPattern: /^https:\/\/images\.unsplash\.com\//, handler: 'CacheFirst', options: { cacheName: 'seed-images', expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 }, cacheableResponse: { statuses: [0, 200] } } },
          { urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//, handler: 'StaleWhileRevalidate', options: { cacheName: 'fonts' } },
        ],
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
})
