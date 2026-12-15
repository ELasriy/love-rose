import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: ['es2022', 'safari16.4'],
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
  },
});
