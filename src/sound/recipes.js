// Recetas de sonido: describen CÓMO suena cada cosa como datos, sin tocar Web Audio. Así se
// pueden probar con `npm test` y las dibuja el mismo código en el navegador y en el laboratorio.
//
// Cada receta recibe el azar con semilla y un contexto y devuelve:
//   { layers, pan, gain, send, priority, bus }
// Una capa es un oscilador (`type: 'osc'`) o ruido filtrado (`type: 'noise'`):
//   wave    sine | triangle | square | sawtooth   (solo osc)
//   f       [inicio, fin] en Hz. En un oscilador es la afinación; en el ruido se ignora.
//   steps   si es mayor que 0, la afinación baja o sube a saltos (estética «8 bits»)
//   gain    volumen de pico, de 0 a 1
//   a, d    ataque y caída, en segundos. Siempre hay un ataque de unos milisegundos: sin clics.
//   delay   retraso de la capa dentro del sonido
//   detune  desafine en céntimos
//   filter  { type, f: [inicio, fin], q }
//   crush   true: pasa por un cuantizador que le da un grano digital
//
// El contexto: `mix` va de 0 (música: senos cálidos) a 1 (programación: pulsos y grano digital).
import { noteFreq } from './scale.js'

export const LOW = 0 // se descarta si hay muchas voces sonando
export const NORMAL = 1
export const HIGH = 2

/** Segundos mínimos entre dos sonidos del mismo tipo. */
export const GAPS = {
  hover: 0.035,
  hoverCard: 0.05,
  press: 0.02,
  release: 0.02,
  select: 0.025,
  tick: 0.03,
  rustle: 0.1,
  key: 0.04,
  slider: 0.04,
  detent: 0.03,
  lock: 0.09,
  sparkle: 0.05,
  dust: 0.03,
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const lerp = (a, b, t) => a + (b - a) * t

/** Los graves necesitan más volumen que los agudos para sonar igual de fuertes. */
const loud = (f) => clamp((900 / f) ** 0.3, 0.7, 1.5)

const note = (degree, rng, cents = 7) => noteFreq(degree, rng.range(-cents, cents))

const lowpass = (f0, f1 = f0, q = 0.7) => ({ type: 'lowpass', f: [f0, f1], q })
const highpass = (f0, f1 = f0, q = 0.7) => ({ type: 'highpass', f: [f0, f1], q })
const bandpass = (f0, f1 = f0, q = 1) => ({ type: 'bandpass', f: [f0, f1], q })

const osc = (o) => ({
  type: 'osc',
  wave: 'sine',
  steps: 0,
  gain: 0.2,
  a: 0.003,
  d: 0.05,
  delay: 0,
  detune: 0,
  ...o,
  f: Array.isArray(o.f) ? o.f : [o.f, o.f],
})

const noise = (o) => ({ type: 'noise', f: [0, 0], gain: 0.1, a: 0.002, d: 0.02, delay: 0, ...o })

/** Programación suena a cuadradas y triangulares; música, a senos con algo de triangular. */
const waveFor = (rng, mix) =>
  rng() < mix ? (rng() < 0.62 ? 'square' : 'triangle') : rng() < 0.78 ? 'sine' : 'triangle'

const WAVE_LEVEL = { sine: 1, triangle: 0.85, square: 0.5, sawtooth: 0.45 }

/** Una nota corta que se adapta a la paleta del mundo en el que suena. */
function blip(rng, c, { degree, from = 1, to = 1, gain = 0.2, a = 0.003, d = 0.05, delay = 0, bright = 1 }) {
  const f = note(degree, rng)
  const wave = waveFor(rng, c.mix)
  const cut = lerp(2600, 6200, c.mix) * rng.range(0.9, 1.12) * bright
  return osc({
    wave,
    f: [f * from, f * to],
    gain: gain * loud(f) * WAVE_LEVEL[wave],
    a,
    d,
    delay,
    filter: lowpass(cut, cut * 0.5),
    steps: wave === 'square' && c.mix > 0.6 ? 3 : 0,
    crush: c.mix > 0.75 && rng.chance(0.5),
  })
}

/** Un chasquido de ruido muy corto: da «aire» y ataque a los sonidos tonales. */
const click = (rng, gain, { hp = 5200, d = 0.009, delay = 0 } = {}) =>
  noise({ filter: highpass(hp * rng.range(0.85, 1.2)), gain, a: 0.0015, d, delay })

const sound = (layers, c, extra = {}) => ({
  layers,
  pan: clamp(c.pan, -1, 1),
  gain: extra.gain ?? 1,
  send: extra.send ?? 0.12,
  priority: extra.priority ?? NORMAL,
  bus: extra.bus ?? 'ui',
})

// Los sonidos que se repiten mucho (scroll y partículas) van a un volumen más bajo que el resto.
const SCROLL_LEVEL = 0.45
const SPARKLE_LEVEL = 0.5

const velocityGain = (c) => 0.55 + 0.45 * clamp(c.velocity, 0, 1)

export const RECIPES = {
  // ── Pasar por encima ─────────────────────────────────────────────────────
  hover(rng, c) {
    const v = velocityGain(c)
    const layers = [
      blip(rng, c, { degree: c.degree ?? rng.int(5, 14), to: rng.range(0.97, 0.995), gain: 0.2 * v, d: rng.range(0.03, 0.055) }),
    ]
    if (rng.chance(0.5 + 0.3 * c.mix)) layers.push(click(rng, 0.05 * v))
    return sound(layers, c, { send: lerp(0.22, 0.1, c.mix), priority: LOW })
  },

  hoverCard(rng, c) {
    const v = velocityGain(c)
    const f = note(c.degree ?? rng.int(2, 9), rng)
    return sound(
      [
        osc({ wave: c.mix > 0.6 && rng.chance(0.5) ? 'triangle' : 'sine', f: [f, f * 0.99], gain: 0.2 * v * loud(f), a: 0.004, d: rng.range(0.06, 0.1), filter: lowpass(lerp(1800, 3600, c.mix), 900) }),
        osc({ wave: 'sine', f: f * 2, gain: 0.06 * v, a: 0.004, d: 0.05, delay: 0.008 }),
      ],
      c,
      { send: 0.2, priority: LOW },
    )
  },

  // ── Pulsar y soltar ──────────────────────────────────────────────────────
  press(rng, c) {
    const code = c.mix > 0.5
    const f = note(rng.int(0, 4), rng)
    return sound(
      [
        osc({
          wave: code ? 'square' : 'sine',
          f: [f * 2.2, f * 0.9],
          gain: (code ? 0.16 : 0.3) * loud(f),
          a: 0.002,
          d: rng.range(0.05, 0.08),
          filter: lowpass(code ? 1800 : 1400, 320),
          steps: code ? 3 : 0,
          crush: code,
        }),
        noise({ filter: bandpass(rng.range(1500, 2300), 1500, 0.9), gain: 0.1, d: 0.014 }),
      ],
      c,
      { send: 0.05 },
    )
  },

  release(rng, c) {
    const degree = c.degree ?? rng.int(7, 12)
    return sound(
      [
        blip(rng, c, { degree, to: 1.5, gain: 0.22, d: 0.075 }),
        click(rng, 0.06, { hp: 7000, d: 0.012 }),
        osc({ wave: 'sine', f: noteFreq(degree + 5, rng.range(-5, 5)), gain: 0.07, a: 0.004, d: 0.1, delay: 0.018 }),
      ],
      c,
      { send: 0.2 },
    )
  },

  select(rng, c) {
    const degree = c.degree ?? rng.int(5, 12)
    return sound(
      [
        blip(rng, c, { degree, to: 1.02, gain: 0.22, d: 0.09 }),
        osc({ wave: 'sine', f: noteFreq(degree + 5, rng.range(-4, 4)), gain: 0.08, a: 0.003, d: 0.13, delay: 0.012 }),
        click(rng, 0.04),
      ],
      c,
      { send: 0.25 },
    )
  },

  toggleOn(rng, c) {
    const degree = c.degree ?? rng.int(4, 9)
    return sound(
      [
        blip(rng, c, { degree, gain: 0.2, d: 0.07 }),
        blip(rng, c, { degree: degree + 2, gain: 0.22, d: 0.11, delay: 0.06 }),
        click(rng, 0.04),
      ],
      c,
      { send: 0.25 },
    )
  },

  toggleOff(rng, c) {
    const degree = c.degree ?? rng.int(4, 9)
    return sound(
      [
        blip(rng, c, { degree: degree + 2, gain: 0.2, d: 0.07 }),
        blip(rng, c, { degree, gain: 0.2, d: 0.1, delay: 0.06 }),
      ],
      c,
      { send: 0.2 },
    )
  },

  // ── Abrir y cerrar ───────────────────────────────────────────────────────
  open(rng, c) {
    const degree = c.degree ?? rng.int(7, 11)
    const f = noteFreq(degree, rng.range(-5, 5))
    return sound(
      [
        noise({ filter: bandpass(500, 3500, 0.9), gain: 0.11, a: 0.03, d: 0.17 }),
        osc({ wave: 'sine', f, gain: 0.2 * loud(f), a: 0.004, d: 0.24, delay: 0.05, filter: lowpass(4200) }),
        osc({ wave: 'sine', f: f * 2.0, gain: 0.07, a: 0.004, d: 0.16, delay: 0.07 }),
      ],
      c,
      { send: 0.32, priority: HIGH },
    )
  },

  close(rng, c) {
    const degree = c.degree ?? rng.int(4, 8)
    const f = noteFreq(degree, rng.range(-5, 5))
    return sound(
      [
        noise({ filter: bandpass(3200, 450, 0.9), gain: 0.1, a: 0.02, d: 0.16 }),
        osc({ wave: 'sine', f: [f, f * 0.8], gain: 0.18 * loud(f), a: 0.004, d: 0.2, delay: 0.02, filter: lowpass(3000) }),
      ],
      c,
      { send: 0.25, priority: HIGH },
    )
  },

  // ── Enlaces ──────────────────────────────────────────────────────────────
  navigate(rng, c) {
    return sound(
      [
        noise({ filter: bandpass(700, 2400, 1), gain: 0.09, a: 0.01, d: 0.1 }),
        blip(rng, c, { degree: c.degree ?? rng.int(5, 10), to: 1.25, gain: 0.18, d: 0.07, delay: 0.015 }),
      ],
      c,
      { send: 0.2 },
    )
  },

  external(rng, c) {
    const degree = c.degree ?? rng.int(6, 10)
    return sound(
      [
        blip(rng, c, { degree, to: 2, gain: 0.2, d: 0.09 }),
        osc({ wave: 'sine', f: noteFreq(degree + 5), gain: 0.08, a: 0.003, d: 0.16, delay: 0.05 }),
        click(rng, 0.05, { hp: 6500 }),
      ],
      c,
      { send: 0.3 },
    )
  },

  // ── Resultados ───────────────────────────────────────────────────────────
  success(rng, c) {
    const base = c.degree ?? rng.int(3, 6)
    const steps = [0, 2, 4]
    return sound(
      steps.map((step, i) =>
        blip(rng, c, { degree: base + step, gain: 0.2, d: 0.16, delay: i * 0.065 }),
      ),
      c,
      { send: 0.38, priority: HIGH },
    )
  },

  error(rng, c) {
    const f = noteFreq(rng.int(0, 2), rng.range(-10, 10))
    const dull = (delay, drop) =>
      osc({ wave: 'sawtooth', f: [f * 1.5, f * drop], gain: 0.16, a: 0.004, d: 0.14, delay, filter: lowpass(700, 300) })
    return sound([dull(0, 1.1), dull(0.1, 0.95), click(rng, 0.03, { hp: 2500 })], c, {
      send: 0.1,
      priority: HIGH,
    })
  },

  // ── Escribir y deslizar ──────────────────────────────────────────────────
  key(rng, c) {
    const v = velocityGain(c)
    return sound(
      [
        noise({ filter: bandpass(rng.range(2000, 3600), 2600, 1.2), gain: 0.11 * v, d: 0.014 }),
        osc({ wave: 'sine', f: note(c.degree ?? rng.int(3, 9), rng), gain: 0.05 * v, a: 0.002, d: 0.022 }),
      ],
      c,
      { send: 0.06, priority: LOW },
    )
  },

  slider(rng, c) {
    const f = note(c.degree ?? rng.int(3, 12), rng, 3)
    return sound(
      [
        osc({ wave: c.mix > 0.6 ? 'triangle' : 'sine', f, gain: 0.13 * loud(f), a: 0.003, d: 0.03, filter: lowpass(4200) }),
        click(rng, 0.03, { d: 0.006 }),
      ],
      c,
      { send: 0.08, priority: LOW },
    )
  },

  // ── Scroll ───────────────────────────────────────────────────────────────
  tick(rng, c) {
    const v = velocityGain(c)
    const code = c.mix > 0.5
    const f = note(c.degree ?? rng.int(4, 12), rng, 4)
    return sound(
      [
        osc({
          wave: code ? 'square' : 'sine',
          f: [f, f * 0.985],
          gain: (code ? 0.075 : 0.13) * v * loud(f),
          a: 0.002,
          d: rng.range(0.014, 0.024),
          filter: lowpass(lerp(3000, 5200, c.mix) * (0.8 + 0.5 * c.velocity)),
          steps: code ? 2 : 0,
        }),
        click(rng, 0.05 * v, { hp: 6000, d: 0.006 }),
      ],
      c,
      { send: 0.08, priority: LOW, bus: 'scroll', gain: SCROLL_LEVEL },
    )
  },

  rustle(rng, c) {
    const v = clamp(c.velocity, 0, 1)
    return sound(
      [noise({ filter: bandpass(rng.range(1200, 1800), rng.range(2200, 3200), 0.8), gain: 0.04 + 0.08 * v, a: 0.02, d: 0.09 })],
      c,
      { send: 0.1, priority: LOW, bus: 'scroll', gain: SCROLL_LEVEL },
    )
  },

  lock(rng, c) {
    const f = note(c.degree ?? rng.int(0, 5), rng, 5)
    return sound(
      [
        osc({ wave: 'sine', f: [f, f * 1.08], gain: 0.13 * loud(f), a: 0.004, d: 0.09 }),
        osc({ wave: 'sine', f: f * 2, gain: 0.05, a: 0.003, d: 0.045, delay: 0.004 }),
      ],
      c,
      { send: 0.18, priority: LOW, bus: 'scroll', gain: SCROLL_LEVEL },
    )
  },

  /**
   * Las partículas de una foto se apartan al pasar el puntero: una chispa muy corta.
   * Programación: un pulso que salta hacia arriba, con grano digital. Música: una gota de cristal
   * (seno con su armónico) que se pierde en la reverberación.
   */
  sparkle(rng, c) {
    const v = velocityGain(c)
    const code = c.mix > 0.5
    const f = note(c.degree ?? rng.int(8, 15), rng, 9)
    if (code) {
      const wave = rng.chance(0.55) ? 'square' : 'triangle'
      return sound(
        [
          osc({ wave, f: [f, f * rng.pick([1.5, 2, 2.5])], steps: 3, gain: 0.1 * v * loud(f) * WAVE_LEVEL[wave], a: 0.002, d: rng.range(0.028, 0.05), filter: lowpass(5200, 2400), crush: rng.chance(0.6) }),
          click(rng, 0.03 * v, { hp: 6500, d: 0.007 }),
        ],
        c,
        { send: 0.12, priority: LOW, gain: SPARKLE_LEVEL },
      )
    }
    const layers = [
      osc({ wave: 'sine', f: [f * 1.012, f], gain: 0.15 * v * loud(f), a: 0.003, d: rng.range(0.08, 0.14), filter: lowpass(4200, 1800) }),
    ]
    if (rng.chance(0.55)) layers.push(osc({ wave: 'sine', f: f * rng.pick([2, 3]), gain: 0.05 * v, a: 0.003, d: rng.range(0.05, 0.09), delay: 0.006 }))
    return sound(layers, c, { send: 0.42, priority: LOW, gain: SPARKLE_LEVEL })
  },

  // ── Reproductor ──────────────────────────────────────────────────────────
  play(rng, c) {
    const degree = rng.int(4, 6)
    const f = noteFreq(degree)
    return sound(
      [
        osc({ wave: 'sine', f: [f, f * 2], gain: 0.2 * loud(f), a: 0.004, d: 0.16, filter: lowpass(4800) }),
        osc({ wave: 'sine', f: noteFreq(degree + 5), gain: 0.07, a: 0.004, d: 0.2, delay: 0.07 }),
        click(rng, 0.05),
      ],
      c,
      { send: 0.3, priority: HIGH },
    )
  },

  pause(rng, c) {
    const f = noteFreq(rng.int(6, 8))
    return sound(
      [
        osc({ wave: 'sine', f: [f, f * 0.5], gain: 0.19 * loud(f), a: 0.004, d: 0.14, filter: lowpass(3400) }),
        click(rng, 0.04, { hp: 4000 }),
      ],
      c,
      { send: 0.22, priority: HIGH },
    )
  },

  next(rng, c) {
    const degree = rng.int(6, 9)
    return sound(
      [blip(rng, c, { degree, gain: 0.2, d: 0.06 }), blip(rng, c, { degree: degree + 2, gain: 0.2, d: 0.09, delay: 0.05 })],
      c,
      { send: 0.22 },
    )
  },

  prev(rng, c) {
    const degree = rng.int(6, 9)
    return sound(
      [blip(rng, c, { degree: degree + 2, gain: 0.2, d: 0.06 }), blip(rng, c, { degree, gain: 0.2, d: 0.09, delay: 0.05 })],
      c,
      { send: 0.22 },
    )
  },

  // ── La barra ─────────────────────────────────────────────────────────────
  grab(rng, c) {
    const f = note(rng.int(0, 3), rng)
    return sound(
      [
        osc({ wave: 'sine', f: [f * 2.4, f], gain: 0.34 * loud(f), a: 0.003, d: 0.1, filter: lowpass(1600, 400) }),
        noise({ filter: bandpass(1800, 1200, 0.9), gain: 0.09, d: 0.02 }),
      ],
      c,
      { send: 0.1, priority: HIGH },
    )
  },

  detent(rng, c) {
    const f = note(c.degree ?? rng.int(3, 14), rng, 3)
    const wave = waveFor(rng, c.mix)
    return sound(
      [
        osc({ wave, f, gain: 0.15 * loud(f) * WAVE_LEVEL[wave], a: 0.002, d: 0.04, filter: lowpass(lerp(3000, 5600, c.mix)), crush: c.mix > 0.8 }),
        click(rng, 0.045, { d: 0.007 }),
      ],
      c,
      { send: 0.14, priority: LOW },
    )
  },

  armed(rng, c) {
    const degree = rng.int(7, 9)
    return sound(
      [blip(rng, c, { degree, gain: 0.2, d: 0.14 }), blip(rng, c, { degree: degree + 3, gain: 0.2, d: 0.2, delay: 0.07 })],
      c,
      { send: 0.35, priority: HIGH },
    )
  },

  snap(rng, c) {
    const f = note(rng.int(0, 3), rng)
    return sound(
      [
        osc({ wave: 'sine', f: [f * 1.8, f * 0.7], gain: 0.3 * loud(f), a: 0.003, d: 0.12, filter: lowpass(1500, 300) }),
        noise({ filter: lowpass(900), gain: 0.07, d: 0.03 }),
      ],
      c,
      { send: 0.12, priority: HIGH },
    )
  },

  /** Cambio de mundo: en programación, arpegio digital; en música, una oleada cálida. */
  world(rng, c) {
    if (c.world === 'code') {
      const degrees = [5, 7, 9, 12]
      return sound(
        [
          noise({ filter: highpass(900, 6000, 0.8), gain: 0.07, a: 0.01, d: 0.2 }),
          ...degrees.map((degree, i) =>
            osc({ wave: 'square', f: note(degree, rng, 4), gain: 0.085, a: 0.003, d: 0.07, delay: 0.02 + i * 0.05, filter: lowpass(5200), steps: 2, crush: true }),
          ),
        ],
        c,
        { send: 0.25, priority: HIGH },
      )
    }
    if (c.world === 'music') {
      const degrees = [0, 3, 5]
      return sound(
        [
          noise({ filter: lowpass(250, 2200, 0.7), gain: 0.13, a: 0.08, d: 0.45 }),
          osc({ wave: 'sine', f: [55, 55], gain: 0.28, a: 0.03, d: 0.5 }),
          ...degrees.map((degree, i) =>
            osc({ wave: i === 1 ? 'triangle' : 'sine', f: note(degree, rng, 5), gain: 0.1, a: 0.05, d: 0.6, delay: 0.03 * i, filter: lowpass(2600) }),
          ),
        ],
        c,
        { send: 0.42, priority: HIGH },
      )
    }
    return sound(
      [
        noise({ filter: bandpass(2400, 500, 0.8), gain: 0.08, a: 0.02, d: 0.3 }),
        osc({ wave: 'sine', f: note(5, rng, 4), gain: 0.16, a: 0.004, d: 0.28, delay: 0.04 }),
        osc({ wave: 'sine', f: note(8, rng, 4), gain: 0.12, a: 0.004, d: 0.34, delay: 0.1 }),
      ],
      c,
      { send: 0.35, priority: HIGH },
    )
  },

  // ── Entrada ──────────────────────────────────────────────────────────────
  whoosh(rng, c) {
    return sound(
      [noise({ filter: bandpass(400, 5200, 0.8), gain: 0.14, a: 0.03, d: 0.28 })],
      c,
      { send: 0.3, priority: HIGH, bus: 'intro' },
    )
  },

  /** Un grano de polvo de la entrada: un soplo de ruido blanco brevísimo, sin tono. */
  dust(rng, c) {
    const v = velocityGain(c)
    const hi = rng.range(3000, 9000)
    return sound(
      [noise({ filter: bandpass(hi, hi * rng.range(0.55, 0.9), 0.6), gain: 0.2 * v, a: 0.002, d: rng.range(0.008, 0.03) })],
      c,
      { send: 0.3, priority: LOW, bus: 'intro' },
    )
  },

  /** Aparece el nombre: un golpe grave con una nota encima. */
  stinger1(rng, c) {
    return sound(
      [
        osc({ wave: 'sine', f: [110, 48], gain: 0.5, a: 0.004, d: 0.5, filter: lowpass(900) }),
        noise({ filter: lowpass(1400, 300, 0.7), gain: 0.16, a: 0.003, d: 0.22 }),
        osc({ wave: 'sine', f: noteFreq(5), gain: 0.16, a: 0.004, d: 0.4, delay: 0.02 }),
        osc({ wave: 'sine', f: noteFreq(10), gain: 0.06, a: 0.004, d: 0.3, delay: 0.03 }),
      ],
      c,
      { send: 0.4, priority: HIGH, bus: 'intro' },
    )
  },

  /** Aparece la barra: un barrido que se cierra en un clic. */
  stinger2(rng, c) {
    return sound(
      [
        noise({ filter: bandpass(400, 5200, 1), gain: 0.12, a: 0.05, d: 0.22 }),
        osc({ wave: 'sine', f: noteFreq(10), gain: 0.2, a: 0.003, d: 0.2, delay: 0.2 }),
        click(rng, 0.07, { hp: 4500, d: 0.012, delay: 0.2 }),
      ],
      c,
      { send: 0.35, priority: HIGH, bus: 'intro' },
    )
  },

  /** Aparecen los textos: un destello en arpegio. */
  stinger3(rng, c) {
    return sound(
      [5, 7, 10, 12, 14].map((degree, i) =>
        osc({ wave: 'sine', f: noteFreq(degree, rng.range(-4, 4)), gain: 0.13, a: 0.003, d: 0.3, delay: i * 0.05, filter: lowpass(5200) }),
      ),
      c,
      { send: 0.45, priority: HIGH, bus: 'intro' },
    )
  },

  /** Final de la entrada: acorde en La menor con novena. */
  resolve(rng, c) {
    return sound(
      [0, 3, 5, 7, 11].map((degree, i) =>
        osc({ wave: i === 0 ? 'triangle' : 'sine', f: noteFreq(degree, rng.range(-3, 3)), gain: i === 0 ? 0.1 : 0.085, a: 0.02, d: 1.0, delay: i * 0.015, filter: lowpass(3200) }),
      ),
      c,
      { send: 0.5, priority: HIGH, bus: 'intro' },
    )
  },
}

export const RECIPE_NAMES = Object.keys(RECIPES)

/** Contexto completo con los valores por omisión. */
export const withDefaults = (context = {}) => ({
  mix: 0.5,
  velocity: 0.8,
  pan: 0,
  degree: undefined,
  world: 'home',
  ...context,
})

/** Construye el sonido `name`; `null` si no existe. */
export function makeSound(name, rng, context) {
  const recipe = RECIPES[name]
  return recipe ? recipe(rng, withDefaults(context)) : null
}
