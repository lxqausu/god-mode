import { defineConfig } from 'vite'
import { cpSync, copyFileSync, readFileSync } from 'node:fs'

// Keep the model loader independent of third-party CDNs and of the Pages subpath.
cpSync('node_modules/@mediapipe/tasks-vision/wasm', 'public/wasm', { recursive: true })
copyFileSync('node_modules/three/LICENSE', 'public/three-license.txt')

// Keep the controls and renderer in the same response as their HTML. Only
// tracking needs another request, after the user presses the camera button.
const inlineStartup = {
  name: 'inline-startup',
  apply: 'build',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const html = bundle['index.html'].source
      const entry = Object.values(bundle).find((item) => item.type === 'chunk' && item.isEntry)
      const css = Object.values(bundle).find((item) => item.fileName.endsWith('.css'))
      const scriptTag = /<script type="module"[^>]* src="[^"]+"><\/script>/
      const styleTag = /<link rel="stylesheet"[^>]+>/
      if (
        !entry ||
        entry.imports.length ||
        entry.code.includes('__VITE_PRELOAD__') ||
        !css ||
        !scriptTag.test(html) ||
        !styleTag.test(html)
      ) {
        throw Error('Expected one self-contained entry module and stylesheet')
      }
      const logo = readFileSync('public/mark.svg').toString('base64')
      const code = entry.code
        .replaceAll('import.meta.url', 'document.baseURI')
        .replace(/<\/script/gi, '<\\/script')
      const page = html
        .replace(/<script id="source-launcher">[\s\S]*?<\/script>/, '')
        .replaceAll('./mark.svg', 'data:image/svg+xml;base64,' + logo)
        .replace(styleTag, () => `<style>${css.source}</style>`)
        .replace(scriptTag, '')
        .replace('</body>', () => `<script>(()=>{"use strict";${code}\n})()</script></body>`)
      delete bundle[entry.fileName]
      delete bundle[css.fileName]
      bundle['index.html'].source = page
    },
  },
}
export default defineConfig({
  base: './',
  plugins: [inlineStartup],
  build: {
    // Dynamic imports now resolve relative to index.html.
    assetsDir: '',
    assetsInlineLimit: 10000,
    target: ['chrome80', 'firefox78', 'safari14'],
  },
})
