import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

// `base` is configurable for static hosting under a subdirectory (e.g. GitHub Pages
// project pages served from /career-studio/). Set CS_BASE when building for a subpath:
//   CS_BASE=/career-studio/ npm run build
// Routing uses HashRouter so deep links and refreshes work on any static host.
export default defineConfig({
  base: process.env.CS_BASE || '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false, // registered manually in UpdateToast for the prompt UI
      includeAssets: [
        'favicon.ico', 'favicon.svg', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png',
        'apple-touch-icon.png', 'brand-mark.png', 'icon-192.png', 'icon-512.png',
      ],
      manifest: {
        name: 'Career Studio by Dhurta',
        short_name: 'Career Studio',
        description: 'Create resumes, CVs, cover letters, portfolios and personal websites — private and offline-capable.',
        theme_color: '#0b0b12',
        background_color: '#0b0b12',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'apple-touch-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
        ],
      },
      workbox: {
        // App shell + all app chunks cached for offline use. Heavy processing
        // libraries (pdf.js, mammoth, docx) are included so those features work
        // offline once visited; OCR still needs the network for its model.
        globPatterns: ['**/*.{js,mjs,css,html,svg,woff2}'],
        navigateFallback: null, // HashRouter — no SPA fallback needed
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});
