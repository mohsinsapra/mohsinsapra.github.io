import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Served at https://mohsin.se/tools/ob-calculator/. The build writes straight into that folder.
export default defineConfig({
  plugins: [react()],
  base: '/tools/ob-calculator/',
  build: { outDir: '../../tools/ob-calculator', emptyOutDir: true, sourcemap: false, target: 'es2020' },
})
