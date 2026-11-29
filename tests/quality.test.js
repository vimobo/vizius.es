import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createQuality } from '../src/engine/quality.js'

// Simula `seconds` de animación con unos fps que dependen del nivel de calidad.
function run(quality, seconds, fpsFor) {
  let time = 0
  while (time < seconds) {
    const dt = 1 / fpsFor(quality.level)
    quality.sample(dt)
    time += dt
  }
}

test('a 60 fps mantiene la calidad máxima', () => {
  const quality = createQuality(() => {})
  run(quality, 30, () => 60)
  assert.equal(quality.level, 0)
})

test('baja la calidad hasta que los fps son aceptables', () => {
  const quality = createQuality(() => {})
  run(quality, 40, (level) => [30, 40, 52, 60, 60][level])
  assert.equal(quality.level, 2)
})

test('un parón aislado no baja la calidad', () => {
  const quality = createQuality(() => {})
  run(quality, 10, () => 60)
  run(quality, 1.6, () => 20)
  run(quality, 10, () => 60)
  assert.equal(quality.level, 0)
})

test('si el navegador limita a 30 fps, no degrada la imagen', () => {
  const quality = createQuality(() => {})
  run(quality, 60, () => 30)
  assert.equal(quality.level, 0)
})

test('en un equipo muy lento llega al nivel mínimo', () => {
  const quality = createQuality(() => {})
  run(quality, 60, (level) => [12, 16, 21, 28, 38][level])
  assert.equal(quality.level, 4)
})
