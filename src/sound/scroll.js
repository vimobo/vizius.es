// Cuándo suena el scroll. Un «trinquete»: cada cierta distancia recorrida suena una nota, y las
// notas suben y bajan por la escala según dónde estés, así que al desplazarte se oye un arpegio.
// Sin DOM: recibe posiciones y tiempos y devuelve eventos.
import { pingPong } from './scale.js'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** Notas distintas que recorre el arpegio antes de volver. */
export const SCROLL_NOTES = 9
/** Primer grado de la escala que usa el scroll. */
export const SCROLL_BASE = 4

/**
 * @param pitch    px que hay que recorrer para que suene una nota
 * @param minGap   segundos mínimos entre dos notas
 * @param maxJump  un salto mayor (restaurar la posición al volver a una página) no suena
 */
export function createScrollTracker({ pitch = 84, minGap = 0.032, maxJump = 1500, rustleSpeed = 3200 } = {}) {
  let last = null
  let lastTime = 0
  let accumulated = 0
  let speed = 0
  let lastTick = -Infinity
  let lastRustle = -Infinity

  return {
    /** Olvida la posición: se llama al cambiar de página. */
    reset() {
      last = null
      accumulated = 0
      speed = 0
    },
    /** `position` en px y `now` en segundos. Devuelve una lista de eventos (casi siempre vacía). */
    update(position, now) {
      if (last === null) {
        last = position
        lastTime = now
        return []
      }
      const delta = position - last
      const dt = Math.max(now - lastTime, 0.001)
      last = position
      lastTime = now
      if (delta === 0) return []
      if (Math.abs(delta) > maxJump) {
        accumulated = 0
        return []
      }

      speed += (Math.abs(delta) / dt - speed) * 0.5
      accumulated += Math.abs(delta)
      const direction = delta > 0 ? 1 : -1
      const velocity = clamp(speed / 2600, 0, 1)
      const events = []

      if (speed > rustleSpeed && now - lastRustle >= 0.1) {
        lastRustle = now
        events.push({ type: 'rustle', velocity, direction })
      }
      if (accumulated >= pitch) {
        accumulated %= pitch
        // En desplazamientos muy rápidos suena una de cada dos: sería una ráfaga.
        const sparse = velocity > 0.85 && Math.floor(position / pitch) % 2 === 0
        if (now - lastTick >= minGap && !sparse) {
          lastTick = now
          events.push({
            type: 'tick',
            velocity,
            direction,
            degree: SCROLL_BASE + pingPong(Math.floor(position / pitch), SCROLL_NOTES),
          })
        }
      }
      return events
    },
  }
}
