// Sonido de la barra divisoria: cada «muesca» que cruza al arrastrarla suena como una nota de
// la escala (más aguda cuanto más a la programación) y su velocidad da un siseo. Sin DOM.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** Grados de la escala que recorre la barra de un extremo a otro. */
export const BAR_LOW = 3
export const BAR_HIGH = 15

/** Grado de la escala para una posición de la barra (0 = música, 1 = programación). */
export const degreeAt = (value) => Math.round(BAR_LOW + clamp(value, 0, 1) * (BAR_HIGH - BAR_LOW))

export function createBarTracker({ notch = 0.04 } = {}) {
  let lastIndex = null
  let lastValue = null
  let lastTime = 0
  let speed = 0

  return {
    reset(value) {
      lastIndex = Math.floor(value / notch)
      lastValue = value
      lastTime = 0
      speed = 0
    },
    /**
     * `value` entre 0 y 1; `now` en segundos.
     * Devuelve { crossed, degree, speed }: muescas cruzadas (con signo), la nota de la posición
     * actual y la velocidad suavizada, normalizada de 0 a 1.
     */
    update(value, now) {
      if (lastIndex === null) this.reset(value)
      const index = Math.floor(value / notch)
      const crossed = clamp(index - lastIndex, -3, 3)
      lastIndex = index
      const dt = Math.max(now - lastTime, 0.001)
      if (lastTime) speed += ((Math.abs(value - lastValue) / dt) / 2.2 - speed) * 0.35
      lastValue = value
      lastTime = now
      return { crossed, degree: degreeAt(value), speed: clamp(speed, 0, 1) }
    },
  }
}
