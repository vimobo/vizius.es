// Mientras suena la música del reproductor, los sonidos de la interfaz se callan del todo (el
// hover, los clics, el scroll y las partículas) para no pisarla. Al pausar vuelven. Está aparte de
// index.js porque importa el reproductor y el router.
import { watchEffect } from 'vue'
import { player } from '../music/player.js'
import { duck } from './engine.js'

export function installDucking() {
  watchEffect(() => duck(player.playing ? 0 : 1))
}
