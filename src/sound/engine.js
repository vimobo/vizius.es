// Motor de sonido: un único AudioContext, perezoso, con una cadena
//   voces → bus (ui | scroll | intro) → atenuador (música) → volumen → limitador → salida
// y una reverberación común. Convierte en nodos las recetas de recipes.js.
//
// El navegador no deja sonar nada hasta que el visitante hace un gesto: el contexto se crea (o se
// reanuda) en el primer clic, toque o tecla. Hasta entonces `play` no hace nada, sin errores.
import { reactive } from 'vue'
import { createGate } from './gate.js'
import { GAPS, HIGH, LOW, makeSound } from './recipes.js'
// HIGH y LOW fijan cuántas voces caben según la importancia del sonido (ver `play`).
import { createRng, randomSeed } from './rng.js'

const KEY = 'vx-sound'
const VOLUME = 0.7
const IDLE_MS = 20000 // sin sonar durante este tiempo, el contexto se suspende (ahorra batería)
const MAX_VOICES = 18

function storedMuted() {
  try {
    return localStorage.getItem(KEY) === 'off'
  } catch {
    return false
  }
}

/** Estado visible para la interfaz. */
export const sound = reactive({
  muted: storedMuted(),
  running: false, // el contexto está sonando ahora
  unlocked: false, // ya sonó alguna vez: el navegador ya lo permite
})

let context = null
let graph = null
let duckLevel = 1
let idleTimer = 0
let active = 0
let rng = createRng(randomSeed())
const gate = createGate(GAPS)

// ── Materiales que se generan una sola vez ──────────────────────────────────

/** Dos segundos de ruido blanco, reproducible (así las mediciones del laboratorio coinciden). */
export function makeNoise(audioCtx) {
  const buffer = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 2), audioCtx.sampleRate)
  const data = buffer.getChannelData(0)
  const random = createRng(0x5eed)
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1
  return buffer
}

/** Reverberación corta y brillante: ruido que se apaga rápido, algo suavizado. */
function makeImpulse(audioCtx) {
  const length = Math.floor(audioCtx.sampleRate * 0.55)
  const buffer = audioCtx.createBuffer(2, length, audioCtx.sampleRate)
  const random = createRng(0x1ced)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let smooth = 0
    for (let i = 0; i < length; i++) {
      smooth += ((random() * 2 - 1) - smooth) * 0.4
      data[i] = smooth * (1 - i / length) ** 3
    }
  }
  return buffer
}

/** Curva «escalera» para el grano digital de programación (unos 5 bits). */
export function makeCrushCurve(levels = 18) {
  const curve = new Float32Array(2048)
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1
    curve[i] = Math.round(x * levels) / levels
  }
  return curve
}

// ── Cómo se construye una voz ───────────────────────────────────────────────

/** Una afinación que va de `from` a `to`, suave o a saltos. */
function glide(param, [from, to], steps, start, stop) {
  param.setValueAtTime(from, start)
  if (from === to) return
  if (steps > 0) {
    for (let i = 1; i <= steps; i++) {
      param.setValueAtTime(from * (to / from) ** (i / steps), start + ((stop - start) * i) / (steps + 1))
    }
  } else {
    param.exponentialRampToValueAtTime(to, stop)
  }
}

/**
 * Pasa un sonido (el resultado de una receta) a nodos y lo programa en `when`.
 * `io`: { bus(nombre) → nodo, reverb: nodo | null, noise: AudioBuffer, curve: Float32Array }.
 * Sirve igual para un AudioContext y para un OfflineAudioContext (el laboratorio mide con él).
 * Devuelve el instante en el que termina.
 */
export function renderSound(audioCtx, spec, io, when, onEnd) {
  const pan = audioCtx.createStereoPanner()
  pan.pan.value = spec.pan
  pan.connect(io.bus(spec.bus))
  let send = null
  if (io.reverb && spec.send > 0) {
    send = audioCtx.createGain()
    send.gain.value = spec.send
    pan.connect(send)
    send.connect(io.reverb)
  }

  let finish = when
  let last = null
  for (const layer of spec.layers) {
    const start = when + layer.delay
    const stop = start + layer.a + layer.d

    const envelope = audioCtx.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(layer.gain * spec.gain, start + layer.a)
    envelope.gain.exponentialRampToValueAtTime(0.0001, stop)
    envelope.gain.setValueAtTime(0, stop + 0.001)

    let source
    if (layer.type === 'osc') {
      source = audioCtx.createOscillator()
      source.type = layer.wave
      glide(source.frequency, layer.f, layer.steps, start, stop)
      if (layer.detune) source.detune.value = layer.detune
      source.start(start)
    } else {
      source = audioCtx.createBufferSource()
      source.buffer = io.noise
      source.loop = true
      source.start(start, Math.random() * (io.noise.duration - 0.2))
    }
    source.stop(stop + 0.03)

    let head = source
    if (layer.filter) {
      const filter = audioCtx.createBiquadFilter()
      filter.type = layer.filter.type
      filter.Q.value = layer.filter.q
      glide(filter.frequency, layer.filter.f, 0, start, stop)
      head.connect(filter)
      head = filter
    }
    // El «bitcrush» se aplica a la onda a escala completa y ANTES del volumen: si fuera después,
    // al decaer por debajo de medio escalón la salida saltaría de golpe a 0 (un clic al final).
    if (layer.crush) {
      const shaper = audioCtx.createWaveShaper()
      shaper.curve = io.curve
      head.connect(shaper)
      head = shaper
    }
    head.connect(envelope)
    envelope.connect(pan)

    if (stop >= finish) {
      finish = stop
      last = source
    }
  }

  if (last) {
    last.onended = () => {
      pan.disconnect()
      send?.disconnect()
      onEnd?.()
    }
  } else onEnd?.()
  return finish
}

// ── El contexto y la cadena de salida ───────────────────────────────────────

function build(audioCtx) {
  const gain = (value) => {
    const node = audioCtx.createGain()
    node.gain.value = value
    return node
  }
  const limiter = audioCtx.createDynamicsCompressor()
  limiter.threshold.value = -12
  limiter.knee.value = 8
  limiter.ratio.value = 10
  limiter.attack.value = 0.003
  limiter.release.value = 0.12
  limiter.connect(audioCtx.destination)

  const master = gain(sound.muted ? 0 : VOLUME)
  master.connect(limiter)
  const ducker = gain(duckLevel) // silencia los sonidos de la interfaz cuando suena música
  ducker.connect(master)

  const buses = { ui: gain(1), scroll: gain(0.75), intro: gain(1) }
  for (const bus of Object.values(buses)) bus.connect(ducker)

  const reverb = gain(1)
  const convolver = audioCtx.createConvolver()
  convolver.buffer = makeImpulse(audioCtx)
  const wet = gain(0.9)
  reverb.connect(convolver)
  convolver.connect(wet)
  wet.connect(ducker)

  return {
    master,
    ducker,
    io: { bus: (name) => buses[name] ?? buses.ui, reverb, noise: makeNoise(audioCtx), curve: makeCrushCurve() },
  }
}

function mirror() {
  sound.running = context?.state === 'running'
  if (sound.running) sound.unlocked = true
}

function ensure() {
  if (context) return context
  const Constructor = window.AudioContext ?? window.webkitAudioContext
  if (!Constructor) return null
  try {
    context = new Constructor({ latencyHint: 'interactive' })
    graph = build(context)
    context.addEventListener('statechange', mirror)
    mirror()
  } catch (error) {
    console.warn('Sin sonido de interfaz.', error)
    context = null
    graph = null
  }
  return context
}

/** Se llama desde un gesto del visitante (clic, toque, tecla). */
export function unlock() {
  if (sound.muted || document.hidden) return
  if (context?.state === 'running') return
  if (!ensure()) return
  if (context.state !== 'running') context.resume().catch(() => {})
}

/** El contexto y su cadena, para las capas continuas (loops.js). `null` si aún no suena. */
export function getAudio() {
  return context && context.state === 'running' ? { ctx: context, io: graph.io } : null
}

export function setMuted(muted) {
  sound.muted = muted
  try {
    localStorage.setItem(KEY, muted ? 'off' : 'on')
  } catch {
    // Sin almacenamiento, vuelve a su valor al recargar.
  }
  if (graph) graph.master.gain.setTargetAtTime(muted ? 0 : VOLUME, context.currentTime, 0.02)
  if (!muted) unlock()
}

/**
 * Atenúa los sonidos de la interfaz (1 = nada, 0,5 = mitad, 0 = silencio). Con 0 ni siquiera se
 * crean las voces. Se recuerda el nivel por si el audio aún no se ha creado.
 */
export function duck(level) {
  duckLevel = level
  if (graph) graph.ducker.gain.setTargetAtTime(level, context.currentTime, level === 0 ? 0.06 : 0.25)
}

function scheduleIdle() {
  clearTimeout(idleTimer)
  idleTimer = setTimeout(() => {
    if (context?.state === 'running' && active === 0) context.suspend().catch(() => {})
  }, IDLE_MS)
}

document.addEventListener('visibilitychange', () => {
  if (!context) return
  if (document.hidden) context.suspend().catch(() => {})
  else if (!sound.muted && sound.unlocked) context.resume().catch(() => {})
})

/**
 * Hace sonar `name`. `options` es el contexto de la receta (mix, velocity, pan, degree, world),
 * más `seed` para repetir exactamente un sonido. Nunca lanza errores.
 */
export function play(name, options = {}) {
  if (sound.muted || !context || document.hidden || duckLevel === 0) return
  if (context.state === 'suspended' && sound.unlocked) context.resume().catch(() => {})
  if (!gate.allow(name, performance.now() / 1000)) return

  const { seed, ...recipeContext } = options
  const spec = makeSound(name, seed === undefined ? rng : createRng(seed), recipeContext)
  if (!spec) return
  // Con muchas voces a la vez se descartan primero las de menos importancia.
  const room = spec.priority === LOW ? MAX_VOICES - 6 : spec.priority === HIGH ? MAX_VOICES + 6 : MAX_VOICES
  if (active >= room) return

  active++
  try {
    renderSound(context, spec, graph.io, context.currentTime + 0.005, () => active--)
  } catch (error) {
    active--
    console.warn('No se pudo reproducir', name, error)
  }
  scheduleIdle()
}
