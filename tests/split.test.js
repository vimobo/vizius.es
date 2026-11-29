import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  barX,
  clipFor,
  createSplit,
  EDGE,
  EDGE_COMPACT,
  edgeFor,
  resolveRelease,
} from '../src/engine/split.js'

test('soltar más allá del 85 % entra en la sección', () => {
  assert.deepEqual(resolveRelease(0.9, 0), { world: 'code', rest: 1 })
  assert.deepEqual(resolveRelease(0.1, 0), { world: 'music', rest: 0 })
})

test('soltar a medio camino deja la barra en una posición de lectura', () => {
  assert.deepEqual(resolveRelease(0.7, 0), { world: 'home', rest: 0.72 })
  assert.deepEqual(resolveRelease(0.3, 0), { world: 'home', rest: 0.28 })
  assert.deepEqual(resolveRelease(0.55, 0), { world: 'home', rest: 0.5 })
})

test('un gesto rápido desde el centro no entra en una sección', () => {
  assert.equal(resolveRelease(0.55, 5).world, 'home')
  assert.equal(resolveRelease(0.45, -5).world, 'home')
})

test('el muelle llega a su destino sin salir de los límites', () => {
  const split = createSplit()
  split.settle(1)
  let max = 0
  for (let i = 0; i < 300; i++) {
    split.update(1 / 60)
    max = Math.max(max, split.state.value)
  }
  assert.equal(split.state.value, 1)
  assert.ok(max <= 1)
})

test('el muelle es estable con pocos fps', () => {
  const split = createSplit()
  split.settle(0.72)
  for (let i = 0; i < 100; i++) split.update(1 / 20)
  assert.equal(split.state.value, 0.72)
})

test('arrastrar mueve la barra y calcula la velocidad', () => {
  const split = createSplit()
  split.dragStart(1000)
  split.dragTo(0.6, 1016)
  split.dragTo(0.7, 1032)
  assert.equal(split.state.value, 0.7)
  assert.ok(split.state.velocity > 0)
})

test('sin movimiento reducido no hay muelle', () => {
  const split = createSplit({ instant: true })
  split.settle(0.28)
  assert.equal(split.state.value, 0.28)
})

test('cada mundo solo se ve en su lado de la barra', () => {
  assert.equal(clipFor('code', 1, 1000), 'none')
  assert.equal(clipFor('music', 0, 1000), 'none')
  assert.equal(clipFor('code', 0.6, 1000), 'inset(0 400px 0 0)')
  assert.equal(clipFor('music', 0.6, 1000), 'inset(0 0 0 600px)')
  assert.equal(clipFor('code', 0, 1000), 'inset(0 0 0 100%)')
  assert.equal(clipFor('music', 1, 1000), 'inset(0 0 0 100%)')
  // Cerca del borde el recorte sigue a la barra dibujada, que nunca sale de la pantalla.
  assert.equal(barX(0.99, 1000), 978)
  assert.equal(clipFor('code', 0.99, 1000), 'inset(0 22px 0 0)')
})

test('en pantallas pequeñas la barra se pega al borde', () => {
  assert.equal(edgeFor(1440, 900), EDGE)
  assert.equal(edgeFor(375, 812), EDGE_COMPACT)
  assert.equal(edgeFor(932, 430), EDGE_COMPACT) // móvil en horizontal
  assert.equal(barX(0, 375, edgeFor(375, 812)), EDGE_COMPACT)
  assert.equal(clipFor('code', 0.999 - 0.001, 375, EDGE_COMPACT), 'inset(0 2px 0 0)')
})
