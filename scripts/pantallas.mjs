// Abre la compilación (dist/) con vite preview y recorre las pantallas que andan sin login.
// Falla si alguna tira un error de JavaScript o queda en blanco. Las capturas quedan en /tmp/pantallas.
// Uso: node scripts/pantallas.mjs [ruta ...]   (por defecto: / /portal /reclamo /consulta)
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const rutas = process.argv.slice(2).length ? process.argv.slice(2) : ['/', '/portal', '/reclamo', '/consulta']
const PUERTO = 4317
const salida = '/tmp/pantallas'
mkdirSync(salida, { recursive: true })

const server = spawn('npx', ['vite', 'preview', '--port', String(PUERTO), '--strictPort'], { stdio: 'ignore' })
const base = `http://localhost:${PUERTO}`
for (let i = 0; i < 50; i++) {
  try { await fetch(base); break } catch { await new Promise(r => setTimeout(r, 200)) }
}

const browser = await chromium.launch()
let fallas = 0
for (const [ancho, alto, tipo] of [[1280, 800, 'pc'], [390, 844, 'celular']]) {
  const page = await browser.newPage({ viewport: { width: ancho, height: alto } })
  const errores = []
  page.on('pageerror', e => errores.push(e.message))
  for (const ruta of rutas) {
    errores.length = 0
    await page.goto(base + ruta, { waitUntil: 'load' })
    await page.waitForTimeout(1200)
    const texto = (await page.locator('body').innerText()).trim()
    const archivo = `${salida}/${tipo}${ruta === '/' ? '_inicio' : ruta.replace(/\W+/g, '_')}.png`
    await page.screenshot({ path: archivo })
    const ok = !errores.length && texto.length > 20
    if (!ok) fallas++
    console.log(`${ok ? 'ok   ' : 'FALLA'} ${tipo} ${ruta}  ${errores.length ? 'errores: ' + errores.join(' | ').slice(0, 300) : texto.length > 20 ? '' : 'pantalla en blanco'}  → ${archivo}`)
  }
  await page.close()
}
await browser.close()
server.kill()
process.exit(fallas ? 1 : 0)
