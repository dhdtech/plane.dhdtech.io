import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

const ds = fileURLToPath(new URL('../design-system', import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@ds': ds },
  },
  server: {
    fs: { allow: ['..'] },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const path = id.replace(/\\/g, '/');
          if (!path.includes('/node_modules/')) return undefined;
          if (path.includes('/node_modules/@codemirror/') || path.includes('/node_modules/@lezer/')) {
            return 'vendor-codemirror';
          }
          if (
            path.includes('/node_modules/recharts/') ||
            path.includes('/node_modules/d3-') ||
            path.includes('/node_modules/victory-vendor/') ||
            path.includes('/node_modules/react-smooth/') ||
            path.includes('/node_modules/internmap/') ||
            path.includes('/node_modules/decimal.js-light/')
          ) {
            return 'vendor-charts';
          }
          if (
            path.includes('/node_modules/maplibre-gl/') ||
            path.includes('/node_modules/react-map-gl/') ||
            path.includes('/node_modules/@maplibre/') ||
            path.includes('/node_modules/@mapbox/') ||
            path.includes('/node_modules/@vis.gl/')
          ) {
            return 'vendor-maps';
          }
          if (path.includes('/node_modules/@xyflow/')) return 'vendor-flow';
          if (path.includes('/node_modules/@xterm/')) return 'vendor-xterm';
          if (path.includes('/node_modules/react-pdf/') || path.includes('/node_modules/pdfjs-dist/')) {
            return 'vendor-pdf';
          }
          if (path.includes('/node_modules/frappe-gantt/')) return 'vendor-gantt';
          if (path.includes('/node_modules/@visx/')) return 'vendor-visx';
          return undefined;
        },
      },
    },
  },
});
