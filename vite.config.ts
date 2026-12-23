import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative base ensures assets resolve properly on any GitHub Pages subpath
  base: './',
  plugins: [react()],
})
