import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  // Relative paths, so the site also works in a GitHub Pages subfolder
  base: './',
  plugins: [react()],
  server: {
    // Cloud Run expects the app to listen on 0.0.0.0, not localhost
    host: '0.0.0.0',
    // Cloud Run injects the PORT env var (usually 8080)
    port: process.env.PORT ? parseInt(process.env.PORT) : 8080,
  },
  preview: {
    // Ensure the production preview command also respects these settings
    host: '0.0.0.0',
    port: process.env.PORT ? parseInt(process.env.PORT) : 8080,
    allowedHosts: true, 
  }
});