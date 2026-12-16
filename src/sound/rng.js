// Azar con semilla: la misma semilla da siempre los mismos sonidos (útil para probar y para el
// laboratorio `?sonidos`). Sin DOM ni Web Audio.

/** Generador mulberry32. Devuelve una función `() => [0, 1)` con ayudas añadidas. */
export function createRng(seed = 1) {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.range = (low, high) => low + (high - low) * next()
  next.int = (low, high) => Math.floor(low + (high - low + 1) * next()) // ambos incluidos
  next.chance = (probability) => next() < probability
  next.pick = (list) => list[Math.floor(next() * list.length)]
  return next
}

/**
 * «Bolsa barajada»: reparte todos los elementos antes de repetir y nunca devuelve el mismo
 * dos veces seguidas. Suena a azar, pero sin la sensación de que se repite.
 */
export function createBag(items, rng) {
  let bag = []
  let last
  const refill = () => {
    bag = [...items]
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[bag[i], bag[j]] = [bag[j], bag[i]]
    }
    // El último de la bolsa anterior no puede abrir la siguiente.
    if (bag.length > 1 && bag.at(-1) === last) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]]
  }
  return () => {
    if (!bag.length) refill()
    last = bag.pop()
    return last
  }
}

/** Semilla distinta en cada visita. */
export const randomSeed = () =>
  (globalThis.crypto?.getRandomValues?.(new Uint32Array(1))[0] ?? Date.now()) >>> 0
