import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // BASE : chemin du site quand il n'est pas à la racine (GitHub Pages : /spiritualClothes/).
  base: process.env.BASE || '/',
  plugins: [react()],
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
