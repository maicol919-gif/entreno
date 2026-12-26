import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync, copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

// identificador único de esta compilación: la app lo compara con version.json para saber si hay una versión nueva
const BUILD_ID = Date.now().toString(36)

// versión visible = mayor.menor de package.json (ej. 2.0)
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

export default defineConfig(({command,mode}) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const publicKey = process.env.VITE_SUPABASE_KEY ?? env.VITE_SUPABASE_KEY
  const publicUrl = process.env.VITE_SUPABASE_URL ?? env.VITE_SUPABASE_URL
  let serviceRole = false
  if (publicKey?.split('.').length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(publicKey.split('.')[1], 'base64url').toString('utf8'))
      serviceRole = payload.role === 'service_role'
    } catch { /* publishable keys are opaque; synthetic fixtures are permitted */ }
  }
  if (publicKey?.startsWith('sb_secret_') || serviceRole) {
    throw new Error('No se permite una clave privada de Supabase en una compilación del navegador.')
  }
  if (command === 'build' && (!publicKey || !publicUrl)) {
    throw new Error('Configura VITE_SUPABASE_URL y una clave pública de Supabase antes de compilar.')
  }
  return {
  define: {
    __VERSION__: JSON.stringify(pkg.version.replace(/\.0$/,'')),
    __BUILD_ID__: JSON.stringify(BUILD_ID),
    __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')),
  },
  base: '/entreno/',
  plugins: [
    react(),
    {
      // This ordinary same-origin entry is expressly outside the Workbox
      // navigation fallback and precache. A browser stuck on a historical
      // cached shell can load the exact current build without clearing
      // app storage, signing out or modifying workout data.
      name: 'emit-uncached-recovery-entry',
      writeBundle(output) {
        if (!output.dir) throw new Error('No se pudo localizar el build de Entreno.')
        const directory = join(output.dir, 'demos')
        mkdirSync(directory, { recursive: true })
        copyFileSync(join(output.dir, 'index.html'), join(directory, 'actualizar.html'))
      },
    },
    {
      name: 'emit-version-json',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify({ version: pkg.version.replace(/\.0$/,''), build: BUILD_ID }),
        })
      },
    },
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png'],
      workbox: {
        // La guía es un documento HTML independiente: sin esta exclusión, la navegación
        // de la PWA puede responder index.html de la app en vez del archivo de la demo.
        navigateFallbackDenylist: [/^\/entreno\/demos\//],
        globPatterns: ['**/*.{js,css,html}'],
        globIgnores: ['**/exercise-guides/**', '**/demos/**'],
      },
      manifest: {
        name: 'Entreno',
        short_name: 'Entreno',
        description: 'Registro de entrenamiento personal',
        lang: 'es',
        theme_color: '#0f1115',
        background_color: '#0f1115',
        display: 'standalone',
        start_url: '/entreno/',
        scope: '/entreno/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
  }
})
