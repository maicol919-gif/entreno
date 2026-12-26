// Preserve upstream notices for browser libraries and PWA runtime packages.
// This is an intentionally conservative list, not a license grant for Entreno
// or a certification of asset provenance. Run after npm ci; review whenever
// the browser dependency graph or PWA configuration changes.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const packages = [
  'react','react-dom','scheduler','fflate',
  '@supabase/supabase-js','@supabase/auth-js','@supabase/functions-js',
  '@supabase/postgrest-js','@supabase/realtime-js','@supabase/storage-js',
  '@supabase/phoenix','iceberg-js','tslib',
  'vite-plugin-pwa','workbox-window','workbox-core','workbox-precaching',
  'workbox-routing','workbox-strategies','idb',
]
const lock = JSON.parse(readFileSync('package-lock.json','utf8'))
const parts = ['Entreno — Avisos de dependencias de navegador y runtime PWA',
  'Textos de licencia de los paquetes instalados según package-lock.json. Esta lista conservadora no afirma que cada paquete se incluya íntegramente en el bundle ni concede licencia sobre Entreno, marcas o recursos gráficos. Las licencias y derechos del producto y sus recursos se revisan por separado.']
for (const name of packages.sort()) {
  const dir = join('node_modules',name)
  const metadata = JSON.parse(readFileSync(join(dir,'package.json'),'utf8'))
  if(metadata.version !== lock.packages['node_modules/'+name]?.version) throw Error(`Versión no coincide con lock: ${name}`)
  const files = readdirSync(dir).filter(n=>/^(license|notice|copying)(\.|$)/i.test(n)).sort()
  if(!files.some(n=>/^license/i.test(n))) throw Error(`Falta licencia upstream: ${name}`)
  parts.push(`\n${'='.repeat(68)}\n${name} ${metadata.version} — ${metadata.license}\n${files.map(f=>`${f}\n${readFileSync(join(dir,f),'utf8').replace(/\r\n/g,'\n').trimEnd()}`).join('\n\n')}`)
}
const text = parts.join('\n\n')+'\n'
const dest = 'public/third-party-notices.txt'
if (process.argv.includes('--check')) {
  if(readFileSync(dest,'utf8')!==text) throw Error('Avisos desactualizados. Ejecuta node scripts/generate-third-party-notices.mjs')
} else writeFileSync(dest,text)
console.log(`Avisos de ${packages.length} paquetes comprobados`)
