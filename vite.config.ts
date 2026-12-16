import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The contact form still posts to the WordPress/MetForm install on pellagic.com.
// In production the site is same-origin; locally these paths are proxied there.
const wordpress = { target: 'https://pellagic.com', changeOrigin: true }
const proxy = { '/wp-json': wordpress, '/metform-form': wordpress }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, proxy },
  preview: { port: 4173, strictPort: true, proxy },
  build: { chunkSizeWarningLimit: 1100 },
})
