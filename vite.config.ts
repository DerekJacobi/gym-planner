import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site at /<repo-name>/. Set BASE_PATH in the deploy
// workflow (it defaults to the repo name there); locally it is "/".
export default defineConfig({
  plugins: [react()],
  base: process.env.BASE_PATH || '/',
  build: { chunkSizeWarningLimit: 1500 },
});
