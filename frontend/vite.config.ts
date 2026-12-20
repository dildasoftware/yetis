/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const contractsDir = fileURLToPath(new URL('../docs/contracts', import.meta.url));

// Ekranlar sunucuyu beklemeden docs/contracts/ örnekleriyle çalışabilsin diye
// @contracts takma adı repo kökündeki klasöre bakar; dev sunucusu üst klasörü okuyabilmeli.
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'student-offline-shell',
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const worker = bundle['student/sw.js'];
          if (worker?.type !== 'chunk') this.error('Missing student service worker');
          const assets = Object.keys(bundle)
            .filter((name) => name.startsWith('assets/'))
            .concat('favicon.svg')
            .sort();
          worker.code = worker.code
            .replaceAll('STUDENT_ASSETS', JSON.stringify(assets.map((name) => '/' + name)))
            .replaceAll('STUDENT_CACHE', JSON.stringify('yetis-student-shell-' + assets.join('|')));
        },
      },
    },
  ],
  build: {
    rollupOptions: {
      input: { index: 'index.html', sw: 'src/sw.ts' },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === 'sw' ? 'student/sw.js' : 'assets/[name]-[hash].js',
      },
    },
  },
  resolve: {
    alias: { '@contracts': contractsDir },
  },
  server: {
    port: 5173,
    fs: { allow: ['..'] },
    proxy: { '/api': 'http://localhost:8000' },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
