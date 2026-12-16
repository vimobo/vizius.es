// Soniditos al jugar con las partículas de las fotos de cada sección (programación y música).
// Se mide el recorrido del puntero o del dedo igual que el pincel del motor gráfico (alturas de
// pantalla por segundo) y, cada cierto trozo de camino, suena una `sparkle`: más aguda cuanto más
// arriba, con estéreo según la posición y más fuerte cuanto más deprisa. Parado, no suena.
// Va aparte de ui.js porque necesita saber en qué página está (el router).
import { reducedMotion, pointer, split, ticker } from '../engine/stage.js'
import { play } from './engine.js'
import { mixFromSplit, panAtX } from './mix.js'
import { overInteractive, scrolledRecently } from './ui.js'

const PITCH_FINE = 0.055 // alturas de pantalla entre chispas con ratón (~45 px en 800 px de alto)
const PITCH_TOUCH = 0.085 // con el dedo, más espaciadas
const MIN_SPEED = 0.12 // por debajo de esto (alturas/s) es un temblor, no un gesto
const FULL_SPEED = 2.2 // como en el pincel: con esta velocidad todo suena al máximo
const SECTIONS = new Set(['code', 'music'])

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** `currentWorld()` devuelve el nombre de la página actual: 'home', 'code' o 'music'. */
export function installParticleSound(currentWorld) {
  if (reducedMotion) return // sin movimiento, las partículas no responden: no habría nada que oír

  let known = false
  let lastX = 0
  let lastY = 0
  let travelled = 0

  ticker.add((dt) => {
    if (dt <= 0) return
    const aspect = window.innerWidth / window.innerHeight
    const tracked = pointer.inside && known
    const dx = (pointer.x - lastX) * aspect
    const dy = pointer.y - lastY
    // Al salir y volver a entrar, el salto no cuenta como movimiento.
    known = pointer.inside
    lastX = pointer.x
    lastY = pointer.y

    const quiet =
      !tracked ||
      !SECTIONS.has(currentWorld()) ||
      split.state.dragging ||
      overInteractive() ||
      scrolledRecently(0.3)
    if (quiet) {
      travelled = 0
      return
    }

    const step = Math.hypot(dx, dy)
    const speed = step / dt
    if (speed < MIN_SPEED) {
      travelled = 0
      return
    }

    travelled += step
    const pitch = pointer.fine ? PITCH_FINE : PITCH_TOUCH
    if (travelled < pitch) return
    travelled = 0 // como mucho una chispa por fotograma: sin ráfagas si hay un tirón

    play('sparkle', {
      mix: mixFromSplit(split.state.value),
      velocity: clamp(speed / FULL_SPEED, 0, 1),
      degree: 7 + Math.round(pointer.y * 7) + (Math.random() < 0.35 ? 2 : 0),
      pan: panAtX(pointer.x * window.innerWidth, window.innerWidth),
    })
  })
}
