import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { dayOf, linkFor, upcoming } from '../src/lib/events.js'

const read = (name) => JSON.parse(readFileSync(new URL('../src/data/' + name, import.meta.url), 'utf8'))
const events = read('events.json')
// La plantilla se comprueba igual: copiada tal cual tiene que ser un evento válido.
const template = read('events.template.json')

test('cada evento tiene fecha, lugar, organizador y algún enlace válido', () => {
  assert.equal(template.length, 1)
  const slugs = new Set()
  for (const event of [...events, ...template]) {
    assert.match(event.slug, /^[a-z0-9-]+$/)
    assert.ok(!slugs.has(event.slug), `repetido: ${event.slug}`)
    slugs.add(event.slug)
    for (const date of [event.date, event.endDate ?? event.date]) {
      assert.match(date, /^\d{4}-\d{2}-\d{2}$/, event.slug)
      assert.equal(new Date(date).toISOString().slice(0, 10), date, event.slug)
    }
    assert.ok(event.title && event.city && event.host?.name, event.slug)
    assert.ok(linkFor(event.host.contact) || linkFor(event.post), `sin contacto ni publicación: ${event.slug}`)
    // Un enlace escrito pero mal formado desaparecería sin avisar.
    for (const value of [event.host.contact, event.post, event.tickets]) {
      if (value) assert.ok(linkFor(value), `enlace no válido en ${event.slug}: ${value}`)
    }
  }
})

test('se muestran los que no han pasado, del más cercano al más lejano', () => {
  const list = [
    { slug: 'lejano', date: '2027-03-01' },
    { slug: 'ayer', date: '2027-01-09' },
    { slug: 'hoy', date: '2027-01-10' },
    { slug: 'festival', date: '2027-01-08', endDate: '2027-01-11' },
    { slug: 'ejemplo', date: '2027-02-01', example: true },
    { slug: 'tarde', date: '2027-01-20', time: '23:00' },
    { slug: 'pronto', date: '2027-01-20', time: '18:00' },
  ]
  const slugs = (options) => upcoming(list, '2027-01-10', options).map((e) => e.slug)
  assert.deepEqual(slugs(), ['festival', 'hoy', 'pronto', 'tarde', 'lejano'])
  assert.ok(slugs({ examples: true }).includes('ejemplo'))
})

test('la fecha de hoy es la del calendario local', () => {
  assert.equal(dayOf(new Date(2027, 0, 5, 0, 30)), '2027-01-05')
  assert.equal(dayOf(new Date(2027, 0, 5, 23, 30)), '2027-01-05')
})

test('los contactos aceptan web, Instagram, correo y teléfono, y nada más', () => {
  assert.equal(linkFor('https://instagram.com/p/abc').href, 'https://instagram.com/p/abc')
  assert.equal(linkFor('@sala.ejemplo').href, 'https://www.instagram.com/sala.ejemplo/')
  assert.equal(linkFor('hola@example.com').href, 'mailto:hola@example.com')
  assert.equal(linkFor('mailto:hola@example.com').href, 'mailto:hola@example.com')
  assert.equal(linkFor('+34 600 00 00 00').href, 'tel:+34600000000')
  assert.equal(linkFor('https://example.com').external, true)
  assert.equal(linkFor('hola@example.com').external, false)
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'example.com', 'mailto:a@b.com?bcc=c@d.com', '', undefined]) {
    assert.equal(linkFor(bad), null, String(bad))
  }
})
