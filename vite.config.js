import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// BASE: yayın alt klasörü (GitHub Pages için /misk/); yerelde '/'
export default defineConfig({ base: process.env.BASE || '/', plugins: [react()], server: { host: '127.0.0.1' } })
