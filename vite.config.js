/** @type {import('vite').UserConfig} */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const certFile = path.resolve(__dirname, 'certs/cert.pem')
const keyFile = path.resolve(__dirname, 'certs/key.pem')
const hasCerts = fs.existsSync(certFile) && fs.existsSync(keyFile)

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // accesible desde otros dispositivos de la red local (0.0.0.0)
    port: 5173,
    https: hasCerts
      ? {
          key: fs.readFileSync(keyFile),
          cert: fs.readFileSync(certFile)
        }
      : undefined,
    proxy: {
      '/api': {
        // Si hay certificados, el backend Express escucha también por HTTPS.
        target: hasCerts ? 'https://localhost:4000' : 'http://localhost:4000',
        secure: false,
        changeOrigin: true
      }
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
})
