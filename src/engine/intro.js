// Línea de tiempo de la animación de entrada. Sin DOM: la comparten el motor y la interfaz.

export const INTRO_DURATION = 4.8
const SKIP_SPEED = 6

// Segundos en los que aparecen el nombre, la barra y los textos.
const STEPS = [3.05, 3.6, 4.1]
export const STEP_NAME = 1
export const STEP_BAR = 2
export const STEP_PANELS = 3
export const STEP_DONE = 4

const ramp = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)))
const smooth = (u) => u * u * (3 - 2 * u)

export function stepAt(time) {
  if (time >= INTRO_DURATION) return STEP_DONE
  return STEPS.filter((start) => time >= start).length
}

/** Valores que reciben los shaders en el segundo `time`. */
export function timeline(time) {
  const journey = ramp(time, 0.35, 3.4)
  return {
    dust: smooth(ramp(time, 0, 0.9)), // aparece el polvo
    travel: 2.4 * smooth(journey), // distancia recorrida por la cámara
    speed: 4 * journey * (1 - journey), // acelera y frena
    build: ramp(time, 2.2, 4.4), // todo se ordena
    bar: smooth(ramp(time, 3.6, 4.5)),
  }
}

export function createIntro({ play }) {
  let time = play ? 0 : INTRO_DURATION
  let running = false
  let rate = 1
  const listeners = new Set()

  function moveTo(next) {
    const before = stepAt(time)
    time = Math.min(INTRO_DURATION, next)
    const after = stepAt(time)
    if (after !== before) for (const fn of listeners) fn(after)
  }

  return {
    get time() {
      return time
    },
    get done() {
      return time >= INTRO_DURATION
    },
    get step() {
      return stepAt(time)
    },
    start() {
      running = true
    },
    update(dt) {
      if (running && time < INTRO_DURATION) moveTo(time + dt * rate)
    },
    /** Acelera hasta el final en lugar de cortar de golpe. */
    skip() {
      running = true
      rate = SKIP_SPEED
    },
    finish() {
      moveTo(INTRO_DURATION)
    },
    subscribe(fn) {
      listeners.add(fn)
      fn(stepAt(time))
      return () => listeners.delete(fn)
    },
  }
}
