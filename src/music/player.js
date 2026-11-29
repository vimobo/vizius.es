// Reproductor único: sigue sonando al moverse por la web y nunca arranca solo.
import { computed, reactive } from 'vue'
import music from '../data/music.json'
import releases from '../data/releases.json'
import { audio, ticker } from '../engine/stage.js'
import { bandLevel, playlist } from '../lib/music.js'

export const tracks = playlist(releases, music.previews)

export const player = reactive({
  slug: null,
  playing: false,
  time: 0,
  duration: 0,
  volume: 0.9,
  failed: false,
})

export const current = computed(() => tracks.find((track) => track.slug === player.slug) ?? null)

let element = null
let context = null
let analyser = null
let spectrum = null
let stopLevels = null
let startAt = null // segundo al que saltar cuando se conozca el archivo

// Un solo <video> sirve para canciones y vídeos. Está en la página, sin verse,
// para que el motor pueda usar sus fotogramas también en móviles.
function create() {
  if (element) return
  element = document.createElement('video')
  element.className = 'vx-media'
  element.playsInline = true
  element.setAttribute('playsinline', '')
  element.setAttribute('aria-hidden', 'true')
  element.tabIndex = -1
  document.body.append(element)
  element.preload = 'none'
  element.volume = player.volume
  element.addEventListener('play', () => (player.playing = true))
  element.addEventListener('pause', () => (player.playing = false))
  element.addEventListener('timeupdate', () => {
    if (startAt === null) player.time = element.currentTime
  })
  element.addEventListener('loadedmetadata', () => {
    player.duration = element.duration
    if (startAt !== null) {
      element.currentTime = startAt
      startAt = null
    }
  })
  element.addEventListener('ended', () => step(1))
  element.addEventListener('error', () => {
    if (player.slug) player.failed = true
  })
}

// El analizador solo puede crearse tras un gesto del visitante.
function listen() {
  try {
    if (!context) {
      context = new AudioContext()
      analyser = context.createAnalyser()
      analyser.fftSize = 1024
      analyser.smoothingTimeConstant = 0.72
      context.createMediaElementSource(element).connect(analyser)
      analyser.connect(context.destination)
      spectrum = new Uint8Array(analyser.frequencyBinCount)
    }
    if (context.state === 'suspended') context.resume()
  } catch (error) {
    console.warn('Sin análisis de audio: el fondo no reaccionará.', error)
  }
  stopLevels ??= ticker.add(react)
}

// Sube deprisa y baja despacio, para que el fondo no parpadee.
const follow = (from, to, dt) => from + (to - from) * Math.min(1, (to > from ? 18 : 5) * dt)

function react(dt) {
  let bass = 0
  let mid = 0
  let treble = 0
  if (!element.paused && analyser) {
    analyser.getByteFrequencyData(spectrum)
    bass = bandLevel(spectrum, 1, 5) ** 2.2 // graves: 40–200 Hz
    mid = bandLevel(spectrum, 5, 48) ** 1.5
    treble = Math.min(1, bandLevel(spectrum, 48, 232) * 1.7) ** 1.4
  }
  audio.bass = follow(audio.bass, bass, dt)
  audio.mid = follow(audio.mid, mid, dt)
  audio.treble = follow(audio.treble, treble, dt)
  if (element.paused && audio.bass + audio.mid + audio.treble < 0.003) {
    audio.bass = audio.mid = audio.treble = 0
    stopLevels?.()
    stopLevels = null
  }
}

function start() {
  listen()
  element.play().catch(() => (player.playing = false))
}

/** El elemento que suena (y que, en los vídeos, pone la imagen). */
export function mediaElement() {
  create()
  return element
}

/** Reproduce una canción; si ya es la actual, alterna pausa y reproducción. */
export function play(slug) {
  const track = tracks.find((item) => item.slug === slug)
  if (!track) return
  create()
  if (player.slug === slug) return toggle()
  player.slug = slug
  // Empieza en su momento más fuerte; la barra permite recorrerlo entero.
  startAt = track.start
  player.time = track.start
  player.duration = track.duration
  player.failed = false
  element.src = track.url
  start()
}

export function toggle() {
  if (!element || !player.slug) return
  if (element.paused) start()
  else element.pause()
}

export function pause() {
  element?.pause()
}

export function step(direction) {
  const index = tracks.findIndex((track) => track.slug === player.slug)
  const next = tracks[index + direction]
  if (next) play(next.slug)
}

export function seek(fraction) {
  if (!element || !player.duration) return
  startAt = null // manda lo que elija el visitante
  element.currentTime = Math.min(1, Math.max(0, fraction)) * player.duration
  player.time = element.currentTime
}

export function setVolume(value) {
  player.volume = value
  if (element) element.volume = value
}

export function close() {
  pause()
  player.slug = null
  player.time = 0
}
