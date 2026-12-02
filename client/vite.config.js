// Vite config — React + Tailwind, and a proxy so that fetch('/api/...')
// in the browser goes to our Express server on port 5001.
// (No CORS problems in development, and no server URL inside the React code.)
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5001',
    },
  },
});
