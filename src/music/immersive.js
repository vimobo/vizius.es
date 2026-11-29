// Modo pantalla completa de la música: solo la imagen, el fondo que reacciona y el reproductor.
import { nextTick, reactive } from 'vue'
import { immersive as stage } from '../engine/stage.js'
import { play, player, tracks } from './player.js'

export const immersive = reactive({ active: false })

let fullscreen = false // el navegador concedió la pantalla completa
let opener = null

function apply(active) {
  immersive.active = active
  stage.value = active // el motor dibuja más partículas
  document.documentElement.classList.toggle('is-immersive', active)
  if (!active) document.documentElement.classList.remove('is-idle')
}

/** Se llama desde un gesto del visitante: sin canción elegida, suena la más reciente. */
export async function enter() {
  if (immersive.active) return
  opener = document.activeElement
  if (!player.slug) play(tracks[0].slug)
  apply(true)
  try {
    // Donde no existe (iPhone) el modo ocupa la ventana igualmente.
    if (!document.documentElement.requestFullscreen) return
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    fullscreen = true
    if (!immersive.active) leaveFullscreen() // se salió antes de que llegara
  } catch {
    // El navegador puede negarla; el modo funciona sin ella.
  }
}

function leaveFullscreen() {
  fullscreen = false
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}

export async function exit() {
  if (!immersive.active) return
  apply(false)
  leaveFullscreen()
  await nextTick()
  if (opener?.isConnected) opener.focus({ preventScroll: true })
}

// Con Escape el navegador sale de la pantalla completa sin avisar de la tecla.
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && fullscreen) exit()
})
