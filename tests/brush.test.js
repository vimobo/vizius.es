import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createBrush } from '../src/engine/brush.js'

/** Azar repetible. */
const seeded = (seed = 7) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/** Mueve el puntero en horizontal a `speed` anchos por segundo. */
function move(brush, seconds, speed, { fps = 60, from = 0.1, aspect = 1 } = {}) {
  let x = from
  for (let i = 0; i < seconds * fps; i++) {
    x += speed / fps
    brush.update(1 / fps, { x, y: 0.5, inside: true }, aspect)
  }
}

test('la velocidad solo cambia el tamaño: ni la forma ni la fuerza', () => {
  const still = createBrush(seeded())
  move(still, 1.5, 0)
  const fast = createBrush(seeded())
  move(fast, 1.5, 2.5)
  assert.ok(still.state.speed < 0.01 && fast.state.speed > 0.9)
  const grown = {
    flow: (1 + fast.state.speed * 0.7) / (1 + still.state.speed * 0.7),
    block: (0.75 + fast.state.speed * 0.95) / (0.75 + still.state.speed * 0.95),
  }
  for (const part of ['flow', 'block']) {
    assert.ok(Math.abs(fast.state[part].size / still.state[part].size - grown[part]) < 1e-6, part)
  }
  assert.deepEqual([...fast.state.flow.shape], [...still.state.flow.shape])
  assert.deepEqual([...fast.state.block.sides], [...still.state.block.sides])
  assert.equal(fast.state.strength, still.state.strength)
})

test('al parar, la velocidad vuelve a cero', () => {
  const brush = createBrush(seeded())
  move(brush, 0.5, 2.5)
  const moving = brush.state.speed
  move(brush, 1.5, 0)
  assert.ok(moving > 0.9 && brush.state.speed < 0.02)
})

test('en música la forma fluye sin saltos', () => {
  const brush = createBrush(seeded())
  move(brush, 0.1, 0)
  let before = [...brush.state.flow.shape, brush.state.flow.size]
  let moved = 0
  for (let i = 0; i < 60 * 20; i++) {
    brush.update(1 / 60, { x: 0.1, y: 0.5, inside: true }, 1)
    const now = [...brush.state.flow.shape, brush.state.flow.size]
    const step = Math.max(...now.map((v, j) => Math.abs(v - before[j])))
    assert.ok(step < 0.025, `salto de ${step}`)
    moved += step
    before = now
  }
  assert.ok(moved > 3, 'la forma tiene que ir cambiando')
})

test('en música la huella es más grande que en programación y se mueve más', () => {
  const brush = createBrush(seeded())
  let flow = 0
  let block = 0
  for (let i = 0; i < 60 * 30; i++) {
    brush.update(1 / 60, { x: 0.1, y: 0.5, inside: true }, 1)
    flow += brush.state.flow.size
    block += brush.state.block.size
  }
  assert.ok(flow / block > 1.2, String(flow / block))
})

test('en programación el bloque cambia a tirones', () => {
  const brush = createBrush(seeded())
  const jumps = []
  let before = 1
  for (let i = 0; i < 60 * 12; i++) {
    brush.update(1 / 60, { x: 0.1, y: 0.5, inside: true }, 1)
    const [side] = brush.state.block.sides
    if (side !== before) jumps.push(Math.abs(side - before))
    before = side
  }
  assert.ok(jumps.length > 8)
  assert.ok(jumps.every((jump) => jump > 0.1), 'cada cambio es un escalón')
})

test('formas y tamaños se mantienen dentro de sus límites', () => {
  const brush = createBrush(seeded())
  for (let i = 0; i < 200; i++) {
    move(brush, 0.2, i % 2 ? 2.5 : 0)
    const { flow, block } = brush.state
    const [a, b, c, d, e, f] = flow.shape
    assert.ok(Math.hypot(a, b) <= 0.341 && Math.hypot(c, d) <= 0.281 && Math.hypot(e, f) <= 0.181)
    assert.ok(flow.size > 0.7 && flow.size < 2.2)
    assert.ok(block.size > 0.45 && block.size < 2.35)
    assert.ok([...block.sides].every((side) => side >= 0.45 && side <= 1.4))
  }
})

test('al volver a entrar, el salto del puntero no cuenta como velocidad', () => {
  const brush = createBrush(seeded())
  brush.update(1 / 60, { x: 0.1, y: 0.1, inside: true }, 1.6)
  brush.update(1 / 60, { x: 0.1, y: 0.1, inside: false }, 1.6)
  assert.equal(brush.state.strength, 0)
  brush.update(1 / 60, { x: 0.9, y: 0.9, inside: true }, 1.6)
  assert.equal(brush.state.speed, 0)
})

test('responde parecido a 30 y a 120 fotogramas por segundo', () => {
  const slow = createBrush(seeded())
  move(slow, 0.5, 1.1, { fps: 30 })
  const quick = createBrush(seeded())
  move(quick, 0.5, 1.1, { fps: 120 })
  assert.ok(Math.abs(slow.state.speed - quick.state.speed) < 0.06)
})
