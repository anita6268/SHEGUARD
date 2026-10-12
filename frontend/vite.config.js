import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Use import.meta.url to get the correct directory (handles ESM without __dirname)
const __dirname = dirname(fileURLToPath(import.meta.url));

// Ensure single React 18 version is used throughout.
// The root node_modules has React 19, but the frontend was built with React 18.
// Without this alias, Vitest pre-bundles React from the root (React 19), causing
// "A React Element from an older version of React was rendered" errors.
const react18 = resolve(__dirname, 'node_modules/react');
const reactDom18 = resolve(__dirname, 'node_modules/react-dom');

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      // Exact-match regex aliases prevent 'react' prefix from matching 'react-dom'
      { find: /^react$/, replacement: react18 },
      { find: /^react-dom$/, replacement: reactDom18 },
      { find: /^react\/jsx-runtime$/, replacement: resolve(react18, 'jsx-runtime.js') },
      { find: /^react\/jsx-dev-runtime$/, replacement: resolve(react18, 'jsx-dev-runtime.js') },
      { find: /^react-dom\/client$/, replacement: resolve(reactDom18, 'client.js') },
      { find: /^react-dom\/test-utils$/, replacement: resolve(reactDom18, 'test-utils.js') },
    ],
  },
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
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    server: {
      deps: {
        // Vitest 5: server.deps.inline forces Vite to transform and resolve
        // these modules, so resolve.alias is applied. By default, packages in
        // node_modules are externalized (bypassing both transform and resolve),
        // which means @testing-library/react's internal react/react-dom imports
        // resolve from the root node_modules (React 19) instead of frontend (React 18).
        inline: [/react/],
      },
    },
  },
});
