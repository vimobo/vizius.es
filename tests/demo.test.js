import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { demoSource, probe, resolveMode, sandboxFor } from '../src/lib/demo.js'

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))

test('cada proyecto se abre como corresponde', () => {
  const demo = { demoUrl: 'https://a.vizius-x.es', mode: 'iframe' }
  assert.equal(resolveMode(demo), 'iframe')
  assert.equal(resolveMode({ ...demo, mode: 'api' }), 'api')
  assert.equal(resolveMode({ ...demo, mode: 'external' }), 'external')
  assert.equal(resolveMode({ demoUrl: null }), null)
  assert.equal(resolveMode({ demoUrl: 'javascript:alert(1)', mode: 'iframe' }), null)
})

test('una demo sin HTTPS no se incrusta en una página segura', () => {
  const demo = { demoUrl: 'http://localhost:5181/', mode: 'iframe' }
  assert.equal(resolveMode(demo, 'https:'), 'external')
  assert.equal(resolveMode(demo, 'http:'), 'iframe')
})

test('solo una demo de otro origen conserva su propio origen', () => {
  const site = 'https://vizius-x.es'
  assert.match(sandboxFor('https://a.vizius-x.es/', site), /allow-same-origin/)
  assert.doesNotMatch(sandboxFor('https://vizius-x.es/demo/', site), /allow-same-origin/)
  assert.doesNotMatch(sandboxFor('/demo/', site), /allow-same-origin/)
  assert.doesNotMatch(sandboxFor('https://a.vizius-x.es/', site), /allow-top-navigation/)
})

test('solo la propia web conserva su origen, y solo si se declara como tal', () => {
  const site = 'https://vizius-x.es'
  assert.match(sandboxFor('/', site, { self: true }), /allow-same-origin/)
  assert.doesNotMatch(sandboxFor('/', site), /allow-same-origin/)
  const projects = read('src/data/projects.json')
  assert.deepEqual(projects.filter((p) => p.self).map((p) => [p.slug, p.demoUrl]), [['vizius', '/']])
})

test('el estado usa healthUrl si existe', async () => {
  const calls = []
  const answer = (ok) => async (url, options) => {
    calls.push([url, options.mode])
    return { ok }
  }
  assert.equal(await probe({ demoUrl: 'https://a', healthUrl: 'https://a/h' }, answer(true)), true)
  assert.equal(await probe({ demoUrl: 'https://a', healthUrl: 'https://a/h' }, answer(false)), false)
  assert.equal(await probe({ demoUrl: 'https://b' }, answer(false)), true) // respuesta opaca
  assert.deepEqual(calls.at(-1), ['https://b', 'no-cors'])
})

test('sin conexión la demo figura como caída', async () => {
  const offline = async () => {
    throw new TypeError('fallo de red')
  }
  assert.equal(await probe({ demoUrl: 'https://a' }, offline), false)
})

test('las demos publicadas usan HTTPS o son archivos de la propia web', () => {
  for (const project of read('src/data/projects.json')) {
    if (!project.demoUrl) continue
    if (project.demoUrl.startsWith('/')) {
      assert.ok(existsSync(new URL(`../public${project.demoUrl}`, import.meta.url)), project.demoUrl)
    } else assert.match(project.demoUrl, /^https:\/\//, project.slug)
  }
})

test('una demo propia se incrusta aislada y recibe el idioma', () => {
  const game = { demoUrl: '/juegos/parejas/index.html', mode: 'iframe', localized: true }
  assert.equal(resolveMode(game, 'https:'), 'iframe')
  assert.equal(demoSource(game, 'en'), '/juegos/parejas/index.html?lang=en')
  assert.equal(demoSource({ demoUrl: 'https://a.vizius-x.es/' }, 'en'), 'https://a.vizius-x.es/')
  for (const url of ['//otro.sitio/x', '/\\otro.sitio', 'juegos/x', 'javascript:alert(1)']) {
    assert.equal(resolveMode({ demoUrl: url, mode: 'iframe' }), null, url)
  }
})
