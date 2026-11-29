// Posición de la barra divisoria (0 = todo música, 1 = todo programación).
// No depende del DOM ni de Vue: cambia en cada frame.

export const STOPS = [0, 0.28, 0.5, 0.72, 1]

const STIFFNESS = 120
const DAMPING = 18
const INERTIA = 0.18 // segundos de velocidad que se proyectan al soltar

const clamp = (v) => Math.min(1, Math.max(0, v))

export const EDGE = 22 // px entre la barra anclada y el borde en pantallas grandes
export const EDGE_COMPACT = 2 // en móvil y tablet queda pegada al borde

/** El margen según la ventana. Los mismos cortes que usa el CSS para las pantallas pequeñas. */
export const edgeFor = (width, height) => (width <= 900 || height <= 520 ? EDGE_COMPACT : EDGE)

/** Dónde se dibuja la barra, en píxeles. */
export const barX = (value, width, edge = EDGE) =>
  Math.min(width - edge, Math.max(edge, value * width))

/** Recorte de un mundo: programación solo se ve a la izquierda de la barra y música a la derecha. */
export function clipFor(world, value, width, edge = EDGE) {
  const share = world === 'code' ? value : 1 - value
  if (share >= 0.999) return 'none'
  if (share <= 0.001) return 'inset(0 0 0 100%)'
  const x = barX(value, width, edge)
  return world === 'code' ? `inset(0 ${width - x}px 0 0)` : `inset(0 0 0 ${x}px)`
}

/** Decide dónde acaba la barra al soltarla. */
export function resolveRelease(value, velocity) {
  const projected = clamp(value + velocity * INERTIA)
  // Un gesto rápido solo entra en una sección si la barra ya iba claramente hacia ella.
  if (projected >= 0.85 && value >= 0.62) return { world: 'code', rest: 1 }
  if (projected <= 0.15 && value <= 0.38) return { world: 'music', rest: 0 }
  if (projected >= 0.64) return { world: 'home', rest: 0.72 }
  if (projected <= 0.36) return { world: 'home', rest: 0.28 }
  return { world: 'home', rest: 0.5 }
}

export function createSplit({ instant = false } = {}) {
  const state = { value: 0.5, target: 0.5, velocity: 0, bias: 0, dragging: false }
  const listeners = new Set()
  let dirty = true
  let lastMove = 0

  function update(dt) {
    const before = state.value

    if (!state.dragging) {
      const goal = clamp(state.target + state.bias)
      if (instant) {
        state.value = goal
        state.velocity = 0
      } else {
        // Muelle amortiguado en pasos pequeños para que sea estable a pocos fps.
        const steps = Math.max(1, Math.ceil(dt / (1 / 120)))
        const h = dt / steps
        for (let i = 0; i < steps; i++) {
          state.velocity += ((goal - state.value) * STIFFNESS - state.velocity * DAMPING) * h
          state.value += state.velocity * h
        }
        if (state.value < 0 || state.value > 1) {
          state.value = clamp(state.value)
          state.velocity = 0
        }
        if (Math.abs(goal - state.value) < 0.0004 && Math.abs(state.velocity) < 0.002) {
          state.value = goal
          state.velocity = 0
        }
      }
    } else if (performance.now() - lastMove > 90) {
      state.velocity = 0
    }

    if (dirty || state.dragging || state.value !== before) {
      dirty = false
      for (const fn of listeners) fn(state.value)
    }
  }

  return {
    state,
    update,

    subscribe(fn) {
      listeners.add(fn)
      fn(state.value)
      return () => listeners.delete(fn)
    },

    settle(target, { immediate = false } = {}) {
      state.target = clamp(target)
      state.bias = 0
      if (immediate || instant) {
        state.value = state.target
        state.velocity = 0
      }
      dirty = true
    },

    /** Vuelve a avisar a los suscriptores (p. ej., al cambiar los textos). */
    refresh() {
      dirty = true
    },

    setBias(bias) {
      state.bias = bias
    },

    dragStart(now = performance.now()) {
      state.dragging = true
      state.velocity = 0
      state.bias = 0
      lastMove = now
    },

    dragTo(x, now = performance.now()) {
      const next = clamp(x)
      const elapsed = Math.max((now - lastMove) / 1000, 1 / 240)
      state.velocity = state.velocity * 0.6 + ((next - state.value) / elapsed) * 0.4
      state.value = next
      lastMove = now
      dirty = true
    },

    dragEnd(now = performance.now()) {
      if (now - lastMove > 90) state.velocity = 0
      state.dragging = false
      return resolveRelease(state.value, state.velocity)
    },
  }
}
