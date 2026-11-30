import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { headTags, pageMeta, renderPage, robots, sitemap } from '../src/lib/seo.js'

const read = (path) => JSON.parse(readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8'))
const data = {
  seo: read('data/seo.json'),
  profile: read('data/profile.json'),
  skills: read('data/skills.json'),
  artist: read('data/artist.json'),
  projects: read('data/projects.json'),
  releases: read('data/releases.json'),
  bookings: read('data/bookings.json'),
  messages: { es: read('locales/es.json'), en: read('locales/en.json') },
}
const { seo } = data
const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

test('cada página tiene textos propios, de un largo que los buscadores muestran entero', () => {
  const seen = new Set()
  for (const [name, page] of Object.entries(seo.pages)) {
    assert.match(page.path, /^\/[a-z]*$/, name)
    assert.ok(existsSync(new URL(`../public${page.image}`, import.meta.url)), page.image)
    for (const lang of ['es', 'en']) {
      const title = page.title[lang]
      const description = page.description[lang]
      assert.ok(title.length >= 20 && title.length <= 65, `${name} ${lang}: título de ${title.length}`)
      assert.ok(description.length >= 70 && description.length <= 165, `${name} ${lang}: descripción de ${description.length}`)
      for (const text of [title, description]) {
        assert.ok(!seen.has(text), `repetido: ${text}`)
        seen.add(text)
      }
    }
  }
  assert.match(seo.site, /^https:\/\/[^/]+$/)
})

test('la dirección canónica respeta el idioma que lleva la dirección', () => {
  assert.equal(pageMeta(seo, 'home', 'en').canonical, 'https://vizius-x.es/')
  assert.equal(pageMeta(seo, 'code', 'en', 'en').canonical, 'https://vizius-x.es/code?lang=en')
  assert.equal(pageMeta(seo, 'music', 'es', 'xx').canonical, 'https://vizius-x.es/music')
  assert.equal(pageMeta(seo, undefined, 'es').page, 'home')
  const { alternates } = pageMeta(seo, 'music', 'es')
  assert.deepEqual(alternates.map((a) => a.lang), ['es', 'en', 'x-default'])
  assert.equal(alternates.at(-1).href, 'https://vizius-x.es/music')
})

test('el HTML de cada página lleva su cabecera, sus datos y su texto', () => {
  for (const page of Object.keys(seo.pages)) {
    for (const lang of ['es', 'en']) {
      const meta = pageMeta(seo, page, lang, lang)
      const html = renderPage(template, meta, data)
      assert.ok(html.includes(`<html lang="${lang}">`), page)
      assert.equal(html.match(/<title>/g).length, 1)
      assert.equal(html.match(/name="description"/g).length, 1)
      assert.equal(html.match(/rel="canonical"/g).length, 1)
      assert.ok(html.includes(`href="${meta.canonical}"`))
      assert.equal(html.match(/<h1>/g).length, 1)
      const json = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])
      assert.ok(json['@graph'].some((node) => node['@type'] === 'Person'))
    }
  }
  const code = renderPage(template, pageMeta(seo, 'code', 'es'), data)
  for (const project of data.projects) assert.ok(code.includes(project.description.es.slice(0, 20).replaceAll('"', '&quot;')), project.slug)
  for (const { name } of Object.values(data.skills).flat()) assert.ok(code.includes(name), name)
  const music = renderPage(template, pageMeta(seo, 'music', 'es'), data)
  for (const release of data.releases) assert.ok(music.includes(release.spotify), release.slug)
})

test('al buscar el nombre, la página que lo representa es la portada', () => {
  for (const lang of ['es', 'en']) {
    assert.ok(seo.pages.home.title[lang].startsWith('VIZIUS-X'), lang)
    for (const page of ['code', 'music']) assert.ok(!seo.pages[page].title[lang].startsWith('VIZIUS'), `${page} ${lang}`)
  }
  const music = renderPage(template, pageMeta(seo, 'music', 'es'), data)
  const graph = JSON.parse(music.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph']
  for (const type of ['WebSite', 'MusicGroup']) {
    const node = graph.find((item) => item['@type'] === type)
    assert.equal(node.url, `${seo.site}/`, type)
    assert.ok(node.alternateName.includes('Vizius X'), type)
  }
  assert.ok(music.includes('<a href="/">VIZIUS_X</a>'))
})

test('los textos no pueden romper el HTML', () => {
  const hostile = structuredClone(data)
  hostile.projects[0].description.es = '<script>alert(1)</script> "comillas" </main>'
  const html = renderPage(template, pageMeta(seo, 'code', 'es'), hostile)
  assert.ok(!html.includes('<script>alert(1)'))
  assert.equal(html.match(/<\/main>/g).length, 1)
  assert.throws(() => renderPage('<html></html>', pageMeta(seo, 'home', 'es'), data), /plantilla/)
})

test('las etiquetas para compartir apuntan a direcciones completas', () => {
  const tags = headTags(pageMeta(seo, 'music', 'en'))
  const value = (name) => tags.find(([, a]) => a.property === name)[1].content
  assert.equal(value('og:image'), 'https://vizius-x.es/og/music.jpg')
  assert.equal(value('og:locale'), 'en_US')
})

test('el mapa del sitio recoge cada página e idioma, y robots lo anuncia', () => {
  const xml = sitemap(seo)
  assert.equal(xml.match(/<loc>/g).length, Object.keys(seo.pages).length * 3)
  assert.ok(xml.includes('<loc>https://vizius-x.es/code?lang=en</loc>'))
  assert.match(robots(seo), /Sitemap: https:\/\/vizius-x\.es\/sitemap\.xml/)
  assert.match(robots(seo), /Disallow: \/api\//)
})
