import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base is relative so the build works from any sub-path (GitHub Pages project
// sites live under /repo-name/). Override with `vite build --base=/mi-ruta/`
// if you deploy under a custom sub-path.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    target: 'es2019',
    sourcemap: false,
  },
  test: {
    environment: 'node',
    globals: true,
  },
} as any);
