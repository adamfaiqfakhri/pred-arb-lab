import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base so the build works on GitHub Pages under /pred-arb-lab/ as well as at a domain root.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
