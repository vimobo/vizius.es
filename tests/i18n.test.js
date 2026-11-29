import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { format, lookup, pick, resolveLocale } from '../src/i18n/core.js'

const read = (path) => JSON.parse(readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8'))

const keys = (node, prefix = '') =>
  Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'object' ? keys(value, `${prefix}${key}.`) : [`${prefix}${key}`],
  )

test('los dos idiomas tienen las mismas claves y ninguna vacía', () => {
  const es = read('locales/es.json')
  const en = read('locales/en.json')
  assert.deepEqual(keys(es).sort(), keys(en).sort())
  for (const messages of [es, en]) {
    for (const key of keys(messages)) assert.ok(lookup(messages, key).trim(), key)
  }
})

test('los textos con huecos usan los mismos en ambos idiomas', () => {
  const es = read('locales/es.json')
  const en = read('locales/en.json')
  const holes = (text) => (text.match(/\{\w+\}/g) ?? []).sort()
  for (const key of keys(es)) assert.deepEqual(holes(lookup(es, key)), holes(lookup(en, key)), key)
})

test('todo contenido traducible está en los dos idiomas', () => {
  const check = (node, path) => {
    if (!node || typeof node !== 'object') return
    if ('es' in node || 'en' in node) {
      assert.ok('es' in node && 'en' in node, `falta un idioma en ${path}`)
      assert.equal(Array.isArray(node.es), Array.isArray(node.en), path)
      if (Array.isArray(node.es)) assert.equal(node.es.length, node.en.length, path)
    }
    for (const [key, value] of Object.entries(node)) check(value, `${path}.${key}`)
  }
  for (const file of ['data/profile.json', 'data/projects.json', 'data/bookings.json', 'data/artist.json', 'data/events.json', 'data/events.template.json']) check(read(file), file)
})

test('el idioma inicial respeta dirección, elección previa y navegador', () => {
  assert.equal(resolveLocale({ query: 'en', stored: 'es', languages: ['es-ES'] }), 'en')
  assert.equal(resolveLocale({ query: 'fr', stored: 'es', languages: ['en-US'] }), 'es')
  assert.equal(resolveLocale({ languages: ['es-AR', 'en'] }), 'es')
  assert.equal(resolveLocale({ languages: ['fr-FR'] }), 'en')
  assert.equal(resolveLocale({}), 'en')
})

test('rellena huecos y elige el idioma de un campo', () => {
  assert.equal(format('Hola {name} {x}', { name: 'Ana' }), 'Hola Ana {x}')
  assert.equal(pick({ es: 'Hola', en: 'Hi' }, 'en'), 'Hi')
  assert.equal(pick('Pizarra', 'en'), 'Pizarra')
  assert.deepEqual(pick({ es: ['a'], en: ['b'] }, 'en'), ['b'])
})
