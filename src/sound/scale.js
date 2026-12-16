// Todas las notas salen de una escala pentatónica menor: aunque cada sonido sea aleatorio,
// nunca desafinan entre sí. Sin DOM ni Web Audio.

/** La3. El grado 0 es esta nota; el 5 es La4 (440 Hz). */
export const ROOT = 220
/** Semitonos de la pentatónica menor: La, Do, Re, Mi, Sol. */
export const PENTATONIC = [0, 3, 5, 7, 10]

const modulo = (n, m) => ((n % m) + m) % m

/** Semitonos sobre la raíz del grado `degree` (puede ser negativo). */
export const semitones = (degree) =>
  PENTATONIC[modulo(degree, PENTATONIC.length)] +
  12 * Math.floor(degree / PENTATONIC.length)

/** Frecuencia en Hz del grado `degree`, con un desafine opcional en céntimos. */
export const noteFreq = (degree, cents = 0, root = ROOT) =>
  root * 2 ** ((semitones(degree) + cents / 100) / 12)

/** Sube y baja entre 0 y `length - 1` sin saltos: 0 1 2 3 2 1 0 1 … */
export function pingPong(n, length) {
  if (length < 2) return 0
  const period = 2 * (length - 1)
  const m = modulo(Math.round(n), period)
  return m < length ? m : period - m
}

/**
 * La «escalera» del hover: al pasar deprisa de un elemento a otro, cada sonido sube un grado de
 * la escala; si el puntero se detiene, vuelve a empezar. Al llegar arriba baja de nuevo.
 */
export function createLadder({ length = 9, window = 0.65 } = {}) {
  let index = -1
  let last = -Infinity
  let direction = 1
  return {
    /** `now` en segundos. Devuelve un índice entre 0 y `length - 1`. */
    next(now) {
      if (now - last > window) {
        index = 0
        direction = 1
      } else {
        if (index + direction >= length || index + direction < 0) direction = -direction
        index += direction
      }
      last = now
      return index
    },
  }
}
