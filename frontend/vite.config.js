import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Flask API runs on port 5000; proxying keeps the browser on one origin (no CORS setup needed in dev).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://127.0.0.1:5000', changeOrigin: true } },
  },
})
