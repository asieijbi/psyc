import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {fileURLToPath, URL} from 'node:url';

export default defineConfig(({mode}) => ({
  base: mode === "github-pages" ? "./" : "/",
  plugins: [react(), tailwindcss()],
  resolve: {alias: {'@': fileURLToPath(new URL('./src', import.meta.url))}},
  build: {outDir: mode === "github-pages" ? "dist/pages" : "dist/client", assetsInlineLimit: 0}
}));
