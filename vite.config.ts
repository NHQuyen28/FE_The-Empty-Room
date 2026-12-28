import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    tailwindcss()
  ],
  server: {
    open: true,
    proxy: {
      '/api': {
        target: 'https://be-the-empty-room.onrender.com',
        changeOrigin: true,
        secure: false
      },
      '/healthz': {
        target: 'https://be-the-empty-room.onrender.com',
        changeOrigin: true,
        secure: false
      },
      '/images/UploadPosts': {
        target: 'https://be-the-empty-room.onrender.com',
        changeOrigin: true,
        secure: false
      },
      '/uploads': {
        target: 'https://be-the-empty-room.onrender.com',
        changeOrigin: true,
        secure: false
      },
      '/ws': {
        target: 'https://be-the-empty-room.onrender.com',
        changeOrigin: true,
        secure: false,
        ws: true
      }
    }
  },
  build: {
    target: 'esnext',
    cssMinify: true,
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('vue') || id.includes('pinia')) {
              return 'vendor-vue'
            }
            if (id.includes('lucide-vue-next')) {
              return 'vendor-icons'
            }
            if (id.includes('axios') || id.includes('marked') || id.includes('qrcode')) {
              return 'vendor-utils'
            }
          }
        }
      }
    },
    chunkSizeWarningLimit: 1000
  }
})
