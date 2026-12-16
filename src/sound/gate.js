// Limita cuántas veces por segundo puede sonar cada tipo de sonido. Sin DOM ni Web Audio.

/**
 * `gaps` = { nombre: segundos mínimos entre dos sonidos del mismo tipo }.
 * Un tipo que no aparece no tiene límite.
 */
export function createGate(gaps = {}) {
  const lastAt = new Map()
  return {
    /** `now` en segundos. Si deja pasar el sonido, lo anota como emitido. */
    allow(name, now) {
      const gap = gaps[name] ?? 0
      const previous = lastAt.get(name)
      if (previous !== undefined && now - previous < gap) return false
      lastAt.set(name, now)
      return true
    },
    reset() {
      lastAt.clear()
    },
  }
}
