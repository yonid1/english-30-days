import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base יחסי, כדי שהאתר יעבוד גם תחת /english-30-days/ ב-GitHub Pages
export default defineConfig({
  base: './',
  plugins: [react()],
})
