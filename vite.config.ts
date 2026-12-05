import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import mkcert from 'vite-plugin-mkcert';

export default defineConfig({
  // mkcert only for the HTTPS dev server (gyroscope needs HTTPS on the iPhone), not for builds/CI.
  plugins: [react(), tailwindcss(), { ...mkcert(), apply: 'serve' }],
  base: '/marbly/',
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    https: true,
    host: true,
  },
  build: {
    outDir: 'dist',
  },
});
