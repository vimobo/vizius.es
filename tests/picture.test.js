import assert from 'node:assert/strict'
import { test } from 'node:test'
import { extractPalette } from '../scripts/palette.js'
import {
  alignGrid,
  createPicture,
  gridFor,
  particleCount,
  presenceFor,
  videoGain,
} from '../src/engine/picture.js'
import { MAX_PARTICLES } from '../src/engine/layers/particles.js'

test('solo los vídeos oscuros se aclaran, y con un límite', () => {
  assert.equal(videoGain(0.6), 1)
  assert.equal(videoGain(0.15), 2)
  assert.equal(videoGain(0), 3.2)
  assert.equal(videoGain(undefined), 1)
})

test('la rejilla cuadriculada usa celdas de píxeles enteros y cabe en su hueco', () => {
  for (const width of [220, 646, 940, 1900]) {
    for (const aspect of [1, 1.6]) {
      const grid = gridFor(80000, 1440, aspect)
      const { cell, cols, rows } = alignGrid(grid, width, aspect)
      assert.ok(Number.isInteger(cell) && cell >= 4, `celda ${cell} en ${width}`)
      assert.ok(cell * cols <= width)
      assert.ok(cols <= grid.cols && rows <= grid.rows)
    }
  }
})

test('la rejilla nunca pide más partículas de las que hay', () => {
  for (const [count, width] of [[80000, 1440], [40000, 800], [20000, 390], [22400, 1440]]) {
    for (const aspect of [1, 1.6, 0.5625, 2.4]) {
      const { cols, rows } = gridFor(count, width, aspect)
      assert.ok(cols * rows <= count, `${cols}×${rows} con ${count}`)
      assert.ok(Math.abs(cols / rows - aspect) / aspect < 0.05)
    }
  }
})

test('en pantalla completa se dibujan más partículas y siempre caben', () => {
  assert.equal(particleCount(80000, false), 80000)
  for (const base of [20000, 40000, 80000]) {
    assert.ok(particleCount(base, true) > base * 1.5)
    assert.ok(particleCount(base, true) <= MAX_PARTICLES)
  }
})

test('la rejilla respeta el tamaño de cada dispositivo', () => {
  assert.deepEqual(gridFor(80000, 1440, 1), { cols: 256, rows: 256 })
  assert.deepEqual(gridFor(40000, 800, 1), { cols: 180, rows: 180 })
  assert.deepEqual(gridFor(20000, 390, 1), { cols: 128, rows: 128 })
  assert.deepEqual(gridFor(80000, 1440, 1.6), { cols: 256, rows: 159 })
})

test('la imagen solo está presente en su mundo', () => {
  assert.equal(presenceFor('code', 1), 1)
  assert.equal(presenceFor('code', 0.5), 0)
  assert.equal(presenceFor('music', 0), 1)
  assert.equal(presenceFor('music', 0.5), 0)
})

test('una vista que se va no borra la imagen de la nueva', () => {
  const picture = createPicture()
  const old = Symbol()
  const next = Symbol()
  picture.show(old, { slug: 'a' })
  picture.show(next, { slug: 'b' })
  picture.release(old)
  picture.place(old, { x: 0, y: 0, w: 0, h: 0 })
  assert.equal(picture.state.image.slug, 'b')
  assert.notEqual(picture.state.rect.w, 0)
  picture.release(next)
  assert.equal(picture.state.image, null)
})

test('la paleta va de oscuro a claro', () => {
  const pixels = []
  const colors = [[5, 5, 20], [200, 30, 120], [240, 240, 200], [40, 40, 60], [120, 120, 130]]
  for (let i = 0; i < 500; i++) pixels.push(...colors[i % colors.length])
  const [dark, mid, light] = extractPalette(Uint8Array.from(pixels))
  assert.equal(dark, '#050514')
  assert.equal(mid, '#c81e78')
  assert.equal(light, '#f0f0c8')
})
