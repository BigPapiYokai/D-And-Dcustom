import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  // MUST be relative: the packaged app loads dist/index.html via file://,
  // where an absolute "/assets/..." path resolves to the drive root and
  // 404s, leaving a blank white window.
  base: './',
  root: 'src',
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
