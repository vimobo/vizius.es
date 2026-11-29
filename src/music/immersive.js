// Modo pantalla completa de la música: solo la imagen, el fondo que reacciona y el reproductor.
// Se puede abrir desde cualquier página: lleva a la música y al salir devuelve donde se estaba.
import { nextTick, reactive } from 'vue'
import { immersive as stage } from '../engine/stage.js'
import { router } from '../router.js'
import { rememberScroll } from '../scroll/memory.js'
import { play, player, tracks } from './player.js'

export const immersive = reactive({ active: false })

let fullscreen = false // el navegador concedió la pantalla completa
let opener = null
let cameFrom = null // página desde la que se abrió, si no era la de música

const isPhone = () =>
  window.matchMedia('(pointer: coarse)').matches &&
  Math.min(window.screen.width, window.screen.height) < 600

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

  const { name } = router.currentRoute.value
  cameFrom = name === 'music' ? null : name
  if (cameFrom) rememberScroll(name, document.querySelector('[data-scroller]')?.scrollTop ?? 0)

  apply(true)
  // Antes de cambiar de página: el navegador solo la concede justo después del toque.
  const screen = enterFullscreen()
  if (cameFrom) await router.push({ name: 'music' })
  await screen
}

/** Pantalla completa y, en el móvil, en horizontal. Si algo no se puede, el modo sigue igual. */
async function enterFullscreen() {
  try {
    // No existe en iPhone: allí el modo ocupa la ventana y se pide girar el móvil.
    if (!document.documentElement.requestFullscreen) return
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    fullscreen = true
    if (!immersive.active) return leaveFullscreen() // se salió antes de que llegara
    // Solo se puede fijar la orientación estando ya en pantalla completa.
    if (isPhone()) await window.screen.orientation?.lock?.('landscape')
  } catch {
    // El navegador puede negar la pantalla completa o el giro.
  }
}

function leaveFullscreen() {
  fullscreen = false
  window.screen.orientation?.unlock?.()
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}

export async function exit() {
  if (!immersive.active) return
  apply(false)
  leaveFullscreen()
  const back = cameFrom
  cameFrom = null
  // Si ya se ha cambiado de página (botón «atrás»), no hay que volver a ningún sitio.
  if (back && router.currentRoute.value.name === 'music') router.back()
  await nextTick()
  if (opener?.isConnected) opener.focus({ preventScroll: true })
}

// Con Escape el navegador sale de la pantalla completa sin avisar de la tecla.
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && fullscreen) exit()
})
