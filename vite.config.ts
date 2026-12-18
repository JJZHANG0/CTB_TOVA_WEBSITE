import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: (process.env.VITE_BASE_PATH || '').replace(/\/+$/, '') + '/',
  plugins: [react()],
  server: { port: 3000 },
  build: {
    // Only requested by the interactive canvases after the page layout is ready.
    rollupOptions: {
      output: { manualChunks: (id) => (id.includes('/node_modules/three/') ? 'three' : undefined) },
    },
    chunkSizeWarningLimit: 650,
  },
})
