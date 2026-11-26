import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    watch: {
      // Folder native tidak perlu dipantau oleh dev server web.
      ignored: ['**/android/**', '**/dist/**'],
    },
  },
});