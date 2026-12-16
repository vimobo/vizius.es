// Diseño sonoro de la web. Lo que usa el resto de la aplicación:
//   sfx('open')            hace sonar una receta (ver recipes.js) con la paleta del mundo actual
//   sound                  estado reactivo: { muted, running, unlocked }
//   toggleMuted()          silenciar o activar (se recuerda entre visitas)
//   installSound()         se llama una vez al arrancar: escuchadores globales e intro
// (el volumen según la música está en ducking.js)
// Los sonidos de la interfaz (hover, clic, teclas, scroll) no hay que pedirlos: los pone ui.js.
import { split } from '../engine/stage.js'
import { play, setMuted, sound, unlock } from './engine.js'
import { attachIntroScore } from './intro.js'
import { mixFromSplit } from './mix.js'
import { installUi, scrolledRecently } from './ui.js'

export { sound, unlock }

/**
 * Un elemento termina de aparecer al desplazarse: un «clic» suave y grave. No suena si la
 * aparición no la provoca el scroll del visitante (filtros, cambio de idioma, restaurar posición).
 */
export function settle() {
  if (scrolledRecently()) play('lock', { mix: mixFromSplit(split.state.value), degree: Math.floor(Math.random() * 6) })
}

/** Hace sonar `name`. `context`: mix, velocity, pan, degree, world, seed. */
export function sfx(name, context = {}) {
  play(name, { mix: mixFromSplit(split.state.value), ...context })
}

export const toggleMuted = () => setMuted(!sound.muted)

/** Activa el sonido aunque estuviera silenciado (hay que llamarla desde un gesto del visitante). */
export function enableSound() {
  if (sound.muted) setMuted(false)
  unlock()
}

let installed = false

export function installSound() {
  if (installed) return
  installed = true
  installUi()
  attachIntroScore()

  // Si el navegador ya permite el audio (visitas recurrentes), no hace falta esperar al gesto.
  try {
    if (!sound.muted && navigator.getAutoplayPolicy?.('audiocontext') === 'allowed') unlock()
  } catch {
    // Navegadores sin esta consulta: se desbloquea con el primer gesto.
  }
}
