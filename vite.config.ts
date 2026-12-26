import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The Django backend has no CORS setup, so in dev we proxy API, media and
// WebSocket requests through Vite. The browser only ever talks to this origin.
const BACKEND = process.env.VITE_BACKEND_URL ?? 'http://localhost:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: BACKEND, changeOrigin: true },
      '/media': { target: BACKEND, changeOrigin: true },
      '/ws': { target: BACKEND, changeOrigin: true, ws: true },
    },
  },
})
