/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const contractsDir = fileURLToPath(new URL('../docs/contracts', import.meta.url));

// Ekranlar sunucuyu beklemeden docs/contracts/ örnekleriyle çalışabilsin diye
// @contracts takma adı repo kökündeki klasöre bakar; dev sunucusu üst klasörü okuyabilmeli.
export default defineConfig({
  plugins: [react()],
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
