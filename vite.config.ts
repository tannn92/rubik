import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

const base = '/rubik/';

export default defineConfig(({ mode }) => ({
  // Bản store nằm sẵn trong app: đường dẫn tương đối, không cần service worker.
  base: mode === 'native' ? './' : base,
  build: { outDir: mode === 'native' ? 'dist-native' : 'dist' },
  worker: { format: 'es' },
  plugins: mode === 'native' ? [] : [
    VitePWA({
      // Không gọi cập nhật ở đâu cả: bản mới chờ tới lần mở app sau, không ngắt phần đang làm.
      registerType: 'prompt',
      injectRegister: 'script-defer',
      workbox: { globPatterns: ['**/*.{js,css,html,png,webmanifest}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'Giải Rubik',
        short_name: 'Giải Rubik',
        description: 'Chụp 6 mặt khối rubik 3x3 và làm theo từng bước để giải.',
        lang: 'vi',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#171a3a',
        theme_color: '#171a3a',
        icons: [
          { src: 'icons/192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { globals: true, include: ['tests/**/*.test.ts'] },
}));
