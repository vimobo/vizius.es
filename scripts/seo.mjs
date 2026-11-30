// Se ejecuta al final de `npm run build`: escribe en dist/ un HTML por página e idioma, el mapa
// del sitio, robots.txt y la página de «no encontrado». Los textos están en src/data/seo.json.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { LOCALES } from '../src/i18n/core.js'
import { pageMeta, renderPage, robots, sitemap } from '../src/lib/seo.js'

const root = join(import.meta.dirname, '..')
const dist = join(root, 'dist')
const read = (path) => JSON.parse(readFileSync(join(root, 'src', path), 'utf8'))

const data = {
  seo: read('data/seo.json'),
  profile: read('data/profile.json'),
  skills: read('data/skills.json'),
  artist: read('data/artist.json'),
  projects: read('data/projects.json'),
  releases: [...read('data/releases.json')].sort((a, b) => b.date.localeCompare(a.date)),
  bookings: read('data/bookings.json'),
  messages: Object.fromEntries(LOCALES.map((lang) => [lang, read(`locales/${lang}.json`)])),
}

const template = readFileSync(join(dist, 'index.html'), 'utf8')
if (template.includes('class="seo"')) throw new Error('dist/ ya está preparado: ejecuta npm run build')

for (const [page, { path }] of Object.entries(data.seo.pages)) {
  const name = path === '/' ? 'index' : path.slice(1)
  // Sin ?lang= (en español para quien no ejecuta JavaScript) y una versión por idioma.
  for (const lang of [null, ...LOCALES]) {
    const meta = pageMeta(data.seo, page, lang ?? 'es', lang)
    writeFileSync(join(dist, `${name}${lang ? `.${lang}` : ''}.html`), renderPage(template, meta, data))
  }
}

writeFileSync(join(dist, 'sitemap.xml'), sitemap(data.seo))
writeFileSync(join(dist, 'robots.txt'), robots(data.seo))
writeFileSync(
  join(dist, '404.html'),
  `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
    <title>Página no encontrada · ${data.seo.name}</title>
    <style>body{display:grid;place-content:center;min-height:100vh;margin:0;padding:24px;text-align:center;font:18px/1.6 system-ui,sans-serif;color:#eef2f8;background:#030308}a{color:#5c9dff}</style>
  </head>
  <body>
    <h1>404</h1>
    <p>Esta página no existe. <span lang="en">This page does not exist.</span></p>
    <p><a href="/">${data.seo.name}</a></p>
  </body>
</html>
`,
)
console.log(`SEO: ${Object.keys(data.seo.pages).length} páginas en ${LOCALES.length + 1} versiones, sitemap.xml y robots.txt`)
