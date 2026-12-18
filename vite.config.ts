import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const authPort = Number(loadEnv(mode, process.cwd(), 'AUTH_PORT').AUTH_PORT || 3001)
  const authServer = `http://127.0.0.1:${authPort}`
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': authServer, '/auth': authServer },
    },
  }
})
