import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  // Loads the React compiler and Tailwind utility styles in Vite.
  plugins: [react(), tailwindcss()],
  // Proxies local API calls so changing Vite ports does not trigger browser CORS blocks.
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
