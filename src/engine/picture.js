// Qué imagen hace de fondo y dónde. Lo escribe la interfaz y lo lee el motor.

export function createPicture() {
  const state = { image: null, rect: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 }, version: 0 }
  // Durante un cambio de vista conviven dos: solo manda la última que pidió imagen.
  let owner = null

  return {
    state,
    show(who, image) {
      owner = who
      state.image = image
      state.version += 1
    },
    place(who, rect) {
      if (who !== owner) return
      state.rect = rect
      state.version += 1
    },
    release(who) {
      if (who !== owner) return
      owner = null
      state.image = null
      state.version += 1
    },
  }
}

/** Cuánto aclarar un vídeo según el brillo medio de su miniatura (0 a 1). */
export function videoGain(brightness = 0.5) {
  return Math.min(3.2, Math.max(1, 0.3 / Math.max(brightness, 0.01)))
}

const smoothstep = (from, to, x) => {
  const u = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return u * u * (3 - 2 * u)
}

/** La imagen se deshace al arrastrar la barra lejos de su mundo. */
export function presenceFor(world, split) {
  return world === 'music' ? 1 - smoothstep(0.05, 0.45, split) : smoothstep(0.55, 0.95, split)
}

const MIN_CELL = 4 // píxeles de dispositivo por celda, hueco incluido

/**
 * Ajusta una rejilla cuadriculada para que cada celda mida un número entero de píxeles.
 * Nunca usa más columnas ni filas que la rejilla de partida.
 */
export function alignGrid(grid, widthPx, aspect) {
  const wanted = Math.min(grid.cols, Math.max(1, Math.floor(widthPx / MIN_CELL)))
  const cell = Math.max(1, Math.floor(widthPx / wanted))
  const cols = Math.min(grid.cols, Math.floor(widthPx / cell))
  const rows = Math.max(1, Math.min(grid.rows, Math.round(cols / aspect)))
  return { cell, cols, rows }
}

export const IMMERSIVE_BOOST = 1.8

/** Cuántas partículas se dibujan: en pantalla completa, casi el doble. */
export const particleCount = (base, immersive) =>
  Math.round(base * (immersive ? IMMERSIVE_BOOST : 1))

/** Columnas y filas de partículas para una imagen, sin gastar más de las disponibles. */
export function gridFor(count, width, aspect) {
  const limit = width < 640 ? 128 : width < 1024 ? 180 : 256
  const side = Math.min(limit, Math.floor(Math.sqrt(count * 0.85)))
  let cols = Math.max(1, Math.round(side * Math.sqrt(aspect)))
  let rows = Math.max(1, Math.floor((side * side) / cols))
  // El lado largo no pasa del límite: es la resolución de la textura de color.
  const excess = Math.max(cols, rows) / limit
  if (excess > 1) {
    cols = Math.round(cols / excess)
    rows = Math.floor(rows / excess)
  }
  return { cols, rows }
}
