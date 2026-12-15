import { defineConfig } from 'vite'
import { cpSync, copyFileSync } from 'node:fs'

// Keep the model loader independent of third-party CDNs and of the Pages subpath.
cpSync('node_modules/@mediapipe/tasks-vision/wasm', 'public/wasm', { recursive: true })
copyFileSync('node_modules/three/LICENSE', 'public/three-license.txt')
export default defineConfig({ base: './' })
