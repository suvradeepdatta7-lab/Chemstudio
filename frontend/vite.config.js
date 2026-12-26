import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    global: 'globalThis',
    'process.env': {},
  },
  server: {
    port: 5173,
    proxy: {
      // Forward /api requests to the local FastAPI backend during development.
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  optimizeDeps: {
    include: [
      'lodash',
      'lodash/fp',
      'ajv/dist/runtime/ucs2length',
      'svgpath',
      'events',
      'file-saver',
      'd3',
      'react-device-detect',
      'paper',
      'jsonschema',
      'cfb',
      'hoist-non-react-statics',
      'font-face-observer',
      'redux',
      'redux-logger',
      'redux-thunk',
      'react-redux',
      'reselect',
      'react-virtualized',
      'react-contexify',
      'subscription',
      'use-resize-observer/polyfilled',
      'ketcher-core',
    ],
    exclude: ['ketcher-standalone'],
  },
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
});
