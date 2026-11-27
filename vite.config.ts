import { defineConfig } from 'vite';
import mkcert from 'vite-plugin-mkcert';

export default defineConfig({
  plugins: [mkcert()],
  base: '/marbly/',
  server: {
    https: true,
    host: true,
  },
  build: {
    outDir: 'dist',
  },
});
