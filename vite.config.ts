import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  server: { port: 5173, host: true },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1800,
    // the SSR bundle only renders HTML: copying public/ (~165 MB) there again is wasted disk
    copyPublicDir: !isSsrBuild,
    // the SSR bundle (scripts/prerender.mjs) never loads Phaser: no manual chunks there
    rollupOptions: isSsrBuild ? {} : { output: { manualChunks: { phaser: ['phaser'] } } },
  },
}));
