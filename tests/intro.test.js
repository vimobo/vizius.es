import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createIntro, INTRO_DURATION, STEP_DONE, stepAt, timeline } from '../src/engine/intro.js'

const advance = (intro, seconds, dt = 1 / 60) => {
  for (let t = 0; t < seconds; t += dt) intro.update(dt)
}

test('la entrada dura entre 4 y 5 segundos', () => {
  assert.ok(INTRO_DURATION >= 4 && INTRO_DURATION <= 5)
})

test('empieza a oscuras y acaba con todo construido', () => {
  assert.deepEqual(timeline(0), { dust: 0, travel: 0, speed: 0, build: 0, bar: 0 })
  const end = timeline(INTRO_DURATION)
  assert.equal(end.dust, 1)
  assert.equal(end.build, 1)
  assert.equal(end.bar, 1)
  assert.equal(end.speed, 0)
})

test('los pasos de la interfaz avanzan en orden', () => {
  const steps = [0, 3.1, 3.7, 4.2, INTRO_DURATION].map(stepAt)
  assert.deepEqual(steps, [0, 1, 2, 3, STEP_DONE])
})

test('no avanza hasta que el motor está listo', () => {
  const intro = createIntro({ play: true })
  advance(intro, 1)
  assert.equal(intro.time, 0)
  intro.start()
  advance(intro, 1)
  assert.ok(intro.time > 0.9)
})

test('saltarla la termina en menos de un segundo', () => {
  const intro = createIntro({ play: true })
  intro.skip()
  advance(intro, 0.85)
  assert.equal(intro.done, true)
})

test('avisa de cada paso una sola vez', () => {
  const intro = createIntro({ play: true })
  const seen = []
  intro.subscribe((step) => seen.push(step))
  intro.start()
  advance(intro, 6)
  assert.deepEqual(seen, [0, 1, 2, 3, 4])
})

test('si no toca verla, nace terminada', () => {
  const intro = createIntro({ play: false })
  assert.equal(intro.done, true)
  assert.equal(intro.step, STEP_DONE)
})
