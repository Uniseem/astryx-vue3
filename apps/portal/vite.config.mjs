import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('.', import.meta.url))
const refs = resolve(root, '../../.reference/node_modules')
const aliases = ['react', 'react-dom', 'lucide-react', '@stylexjs/stylex'].map((name) => ({
  find: name,
  replacement: name === 'lucide-react'
    ? resolve(root, '.tools/astryx-react/runtime/1a8411f8faec8aba/lucide-react')
    : resolve(refs, name),
}))
export default defineConfig({
  root,
  plugins: [
    vue(),
    {
      name: 'site-font-display',
      enforce: 'pre',
      transform(src, id) {
        if (id.endsWith('/fonts.css'))
          return src.replaceAll('font-display: fallback;', 'font-display: swap;')
      },
    },
  ],
  resolve: {
    dedupe: ['vue'],
    alias: [
      ...aliases,
      { find: '@vue-kit', replacement: resolve(root, '.tools/astryx-vue3') },
      {
        find: '@react-kit',
        replacement: resolve(root, '.tools/astryx-react/node_modules/@astryxdesign'),
      },
    ],
  },
  css: { lightningcss: { exclude: 4 } },
  build: {
    target: 'es2022',
    cssTarget: 'es2022',
    chunkSizeWarningLimit: 1700,
    rolldownOptions: {
      input: { reference: resolve(root, 'reference.html') },
    },
  },
})
