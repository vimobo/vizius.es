// Estado compartido entre el motor gráfico y la interfaz, fuera de la reactividad de Vue.
import { createIntro } from './intro.js'
import { createPicture } from './picture.js'
import { createSplit } from './split.js'
import { createTicker } from './ticker.js'

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const ticker = createTicker()
export const split = createSplit({ instant: reducedMotion })
export const picture = createPicture()

// La entrada se reproduce cada vez que se carga la portada (se puede saltar).
// Moverse por la web no la repite. Con ?intro se ve también desde otra página.
const playIntro =
  !reducedMotion &&
  (window.location.pathname === '/' ||
    new URLSearchParams(window.location.search).has('intro'))

export const intro = createIntro({ play: playIntro })

/** Modo pantalla completa de la música: más partículas y más reacción. */
export const immersive = { value: false }

/** Mientras se usa una demo, el fondo no se redibuja. */
export const paused = { value: false }

/** Puntero normalizado: x hacia la derecha, y hacia arriba. */
export const pointer = {
  x: 0.5,
  y: 0.5,
  inside: false,
  fine: window.matchMedia('(pointer: fine)').matches,
}

/** Energía de la música que suena, entre 0 y 1. */
export const audio = { bass: 0, mid: 0, treble: 0 }

/** Medidas del motor, para el panel ?stats. */
export const stats = { fps: 0, particles: 0, pixelRatio: 0, level: 0 }

ticker.add((dt) => {
  intro.update(dt)
  split.update(dt)
})

function track(event) {
  pointer.x = event.clientX / window.innerWidth
  pointer.y = 1 - event.clientY / window.innerHeight
  pointer.inside = true
}

const release = (event) => {
  if (event.pointerType !== 'mouse') pointer.inside = false
}

window.addEventListener('pointermove', track, { passive: true })
window.addEventListener('pointerdown', track, { passive: true })
window.addEventListener('pointerup', release, { passive: true })
window.addEventListener('pointercancel', release, { passive: true })
document.documentElement.addEventListener('pointerleave', () => {
  pointer.inside = false
})
