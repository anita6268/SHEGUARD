import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Manual chunk splitting — large vendor libraries get their own cacheable chunks
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  proxy: {
      '/api': 'http://localhost:5000',
      '/socket.io': { target: 'http://localhost:5000', ws: true },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          leaflet: ['leaflet', 'react-leaflet'],
          motion: ['framer-motion'],
          icons: ['lucide-react'],
          realtime: ['socket.io-client', 'zustand'],
          react: ['react', 'react-dom'],
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
});
