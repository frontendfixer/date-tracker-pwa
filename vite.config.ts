import pkg from './package.json' with { type: 'json' }
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  define: {
    __APP_BUILD__: JSON.stringify(
      `${pkg.version} · ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`,
    ),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Since',
        short_name: 'Since',
        display: 'standalone',
        launch_handler: { client_mode: 'focus-existing' },
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        background_color: '#FBF7F0',
        theme_color: '#FBF7F0',
        icons: [
          {
            src: 'icons/since-bloom-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/since-bloom-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/since-bloom-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: false,
        importScripts: ['/update-bridge.js', '/reminders.js'],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,webmanifest}'],
        navigateFallback: '/index.html',
      },
    }),
  ],
  test: {
    environment: 'node',
    env: { TZ: 'America/New_York' },
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/test/**/*.test.ts'],
  },
})
