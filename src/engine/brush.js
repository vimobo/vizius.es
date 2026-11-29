// La huella con la que el ratón o el dedo apartan las partículas. Tiene dos caracteres:
// en música es una mancha cuya forma fluye sin cortes; en programación, un bloque que cambia
// a tirones. Al moverse deprisa, las dos se hacen más grandes.
// Se calcula una vez por fotograma; los shaders solo hacen unas pocas multiplicaciones.

const FULL_SPEED = 2.2 // alturas de pantalla por segundo con las que el tamaño es máximo
const MORPH = 4 // rapidez con la que el bloque va hacia su siguiente medida
const SIDE_STEP = 0.13 // cuánto crece o mengua un lado del bloque en cada tirón
const FLOW_BASE = 1 // tamaño de la mancha de música quieta; el bloque parte de 0,75
const FLOW_GROW = 0.7 // lo que suma la velocidad en música

// Ondas de 2, 3 y 5 puntas: peso máximo y ritmos (giro, vaivén y latido) en radianes por segundo.
// Los ritmos no son múltiplos entre sí, para que la forma no se repita a la vista.
const LOBES = [
  { most: 0.28, turn: 0.92, sway: 1.21, pulse: 1.47 },
  { most: 0.22, turn: -1.26, sway: 0.79, pulse: 1.03 },
  { most: 0.12, turn: 1.7, sway: 1.55, pulse: 0.69 },
]

const TAU = Math.PI * 2

// Suavizado independiente de los fotogramas por segundo.
const approach = (current, target, rate, dt) =>
  current + (target - current) * (1 - Math.exp(-rate * dt))

export function createBrush(random = Math.random) {
  const state = {
    speed: 0, // 0 quieto, 1 rápido
    strength: 0,
    flow: { size: 1, shape: new Float32Array(LOBES.length * 2) }, // música
    block: { size: 1, sides: new Float32Array([1, 1]) }, // programación
  }

  // Música: cada onda arranca en un punto al azar y avanza de forma continua.
  const phases = LOBES.map(() => [random() * TAU, random() * TAU, random() * TAU])
  const sizePhases = [random() * TAU, random() * TAU]
  let time = 0

  // Programación: metas al azar cada cierto tiempo.
  const goal = [0, 0, 1] // dos lados y el tamaño
  const value = [0, 0, 1]
  let wait = 0

  let known = false
  let lastX = 0
  let lastY = 0
  let vx = 0
  let vy = 0

  function jump() {
    goal[0] = (random() - 0.5) * 0.66
    goal[1] = (random() - 0.5) * 0.56
    goal[2] = 0.7 + random() * 0.65
    wait = 0.35 + random() * 0.75
  }

  function flowShape(grow) {
    LOBES.forEach((lobe, i) => {
      const [start, bend, beat] = phases[i]
      const angle = start + time * lobe.turn + 1.4 * Math.sin(time * lobe.sway + bend)
      const amount = lobe.most * (0.6 + 0.4 * Math.sin(time * lobe.pulse + beat))
      state.flow.shape[i * 2] = Math.cos(angle) * amount
      state.flow.shape[i * 2 + 1] = Math.sin(angle) * amount
    })
    const breath =
      1 + 0.18 * Math.sin(time * 1.23 + sizePhases[0]) + 0.09 * Math.sin(time * 2.17 + sizePhases[1])
    state.flow.size = breath * grow
  }

  return {
    state,

    /** `pointer` va de 0 a 1 en cada eje; `aspect` es ancho entre alto. */
    update(dt, pointer, aspect) {
      if (dt <= 0) return state
      const tracked = pointer.inside && known
      vx = approach(vx, tracked ? ((pointer.x - lastX) * aspect) / dt : 0, 18, dt)
      vy = approach(vy, tracked ? (pointer.y - lastY) / dt : 0, 18, dt)
      // Al salir y volver a entrar el salto no cuenta como movimiento.
      known = pointer.inside
      lastX = pointer.x
      lastY = pointer.y

      const target = Math.min(1, Math.hypot(vx, vy) / FULL_SPEED)
      // Crece enseguida al acelerar y encoge despacio.
      state.speed = approach(state.speed, target, target > state.speed ? 14 : 3.5, dt)
      const grow = 0.75 + state.speed * 0.95

      time += dt
      flowShape(FLOW_BASE + state.speed * FLOW_GROW)

      wait -= dt
      if (wait <= 0) jump()
      for (let i = 0; i < goal.length; i++) value[i] = approach(value[i], goal[i], MORPH, dt)
      for (let i = 0; i < 2; i++) {
        state.block.sides[i] = Math.max(0.45, 1 + Math.floor(value[i] * 9) * SIDE_STEP)
      }
      state.block.size = value[2] * grow

      state.strength = pointer.inside ? 1 : 0
      return state
    },
  }
}
