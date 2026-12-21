import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Las peticiones a /api se reenvían al backend (puerto 3000)
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
