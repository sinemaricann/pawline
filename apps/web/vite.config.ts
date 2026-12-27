import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base './' : derlenen dosyalar herhangi bir alt klasörden (ör. GitHub Pages) çalışır.
export default defineConfig({
  base: './',
  plugins: [react()],
});
