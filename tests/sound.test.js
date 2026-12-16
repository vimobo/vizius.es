import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createBarTracker, degreeAt } from '../src/sound/bar.js'
import { classify, isTyping } from '../src/sound/classify.js'
import { createGate } from '../src/sound/gate.js'
import { AIR_FROM, AIR_TO, bedAt } from '../src/sound/introScore.js'
import { mixAtX, mixFromSplit, panAtX, worldOf } from '../src/sound/mix.js'
import { GAPS, LOW, makeSound, RECIPE_NAMES, RECIPES } from '../src/sound/recipes.js'
import { createBag, createRng } from '../src/sound/rng.js'
import { createScrollTracker, SCROLL_BASE, SCROLL_NOTES } from '../src/sound/scroll.js'
import { createLadder, noteFreq, PENTATONIC, pingPong, semitones } from '../src/sound/scale.js'
import { timeline } from '../src/engine/intro.js'

// ── Azar con semilla ─────────────────────────────────────────────────────────

test('la misma semilla da la misma secuencia y otra semilla, otra distinta', () => {
  const a = createRng(7)
  const b = createRng(7)
  const c = createRng(8)
  const first = Array.from({ length: 20 }, a)
  assert.deepEqual(Array.from({ length: 20 }, b), first)
  assert.notDeepEqual(Array.from({ length: 20 }, c), first)
  for (const value of first) assert.ok(value >= 0 && value < 1)
})

test('range, int, chance y pick respetan sus límites', () => {
  const rng = createRng(3)
  for (let i = 0; i < 500; i++) {
    const r = rng.range(2, 5)
    assert.ok(r >= 2 && r < 5)
    const n = rng.int(3, 6)
    assert.ok(Number.isInteger(n) && n >= 3 && n <= 6)
    assert.ok(['a', 'b'].includes(rng.pick(['a', 'b'])))
  }
  assert.equal(createRng(1).chance(0), false)
  assert.equal(createRng(1).chance(1), true)
})

test('la bolsa barajada reparte todo y nunca repite seguido', () => {
  const items = [1, 2, 3, 4, 5]
  const next = createBag(items, createRng(11))
  const drawn = Array.from({ length: 5 * 40 }, next)
  for (let i = 1; i < drawn.length; i++) assert.notEqual(drawn[i], drawn[i - 1], `repetido en ${i}`)
  for (let round = 0; round < 40; round++) {
    assert.deepEqual([...drawn.slice(round * 5, round * 5 + 5)].sort(), items)
  }
})

// ── Escala ───────────────────────────────────────────────────────────────────

test('todas las notas son de la pentatónica y suben de octava cada cinco grados', () => {
  assert.equal(noteFreq(0), 220)
  assert.equal(noteFreq(5), 440)
  assert.equal(noteFreq(10), 880)
  for (let degree = -10; degree <= 30; degree++) {
    assert.ok(PENTATONIC.includes(((semitones(degree) % 12) + 12) % 12), `grado ${degree}`)
    assert.ok(noteFreq(degree + 1) > noteFreq(degree), `crece en ${degree}`)
  }
})

test('pingPong sube y baja sin saltos', () => {
  const run = Array.from({ length: 40 }, (_, n) => pingPong(n, SCROLL_NOTES))
  for (let i = 1; i < run.length; i++) assert.equal(Math.abs(run[i] - run[i - 1]), 1)
  assert.ok(Math.min(...run) === 0 && Math.max(...run) === SCROLL_NOTES - 1)
  assert.deepEqual(Array.from({ length: 6 }, (_, n) => pingPong(-n, 4)), [0, 1, 2, 3, 2, 1])
})

test('la escalera del hover sube al pasar deprisa y vuelve a empezar al parar', () => {
  const ladder = createLadder({ length: 4, window: 0.5 })
  assert.deepEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((t) => ladder.next(t)), [0, 1, 2, 3, 2, 1, 0])
  assert.equal(ladder.next(5), 0) // se detuvo: reinicia
  assert.equal(ladder.next(5.1), 1)
})

// ── Límite de frecuencia ─────────────────────────────────────────────────────

test('la puerta limita cada tipo por separado', () => {
  const gate = createGate({ hover: 0.05 })
  assert.equal(gate.allow('hover', 1), true)
  assert.equal(gate.allow('hover', 1.02), false)
  assert.equal(gate.allow('press', 1.02), true)
  assert.equal(gate.allow('hover', 1.06), true)
  gate.reset()
  assert.equal(gate.allow('hover', 1.07), true)
})

// ── Recetas: nada puede dar clics, ensordecer ni durar de más ───────────────

const LONG = new Set(['world', 'resolve', 'stinger1', 'stinger2', 'stinger3'])
const SHORT = new Set(['hover', 'press', 'release', 'tick', 'key', 'slider', 'detent', 'lock', 'select', 'rustle', 'sparkle', 'dust'])
const MIXES = [0, 0.1, 0.5, 0.9, 1]

function* everySound() {
  for (const name of RECIPE_NAMES) {
    for (const mix of MIXES) {
      for (let seed = 1; seed <= 25; seed++) {
        for (const world of name === 'world' ? ['home', 'code', 'music'] : ['home']) {
          const spec = makeSound(name, createRng(seed * 977 + mix * 100), {
            mix,
            world,
            velocity: (seed % 5) / 4,
            pan: ((seed % 7) - 3) / 3,
          })
          yield { name, mix, seed, world, spec }
        }
      }
    }
  }
}

const end = (layer) => layer.delay + layer.a + layer.d

test('hay una receta para cada tipo de sonido que la web usa', () => {
  const needed = [
    'hover', 'hoverCard', 'press', 'release', 'select', 'toggleOn', 'toggleOff', 'open', 'close',
    'navigate', 'external', 'success', 'error', 'key', 'slider', 'tick', 'rustle', 'lock', 'play',
    'pause', 'next', 'prev', 'grab', 'detent', 'armed', 'snap', 'world', 'whoosh', 'stinger1',
    'stinger2', 'stinger3', 'resolve',
  ]
  for (const name of needed) assert.ok(RECIPES[name], `falta ${name}`)
  assert.equal(makeSound('no-existe', createRng(1), {}), null)
})

test('toda receta, con cualquier semilla y mezcla, es segura', () => {
  for (const { name, spec, mix, seed } of everySound()) {
    const where = `${name} mix=${mix} seed=${seed}`
    assert.ok(spec.layers.length >= 1 && spec.layers.length <= 7, `capas: ${where}`)
    assert.ok(Math.abs(spec.pan) <= 1, `pan: ${where}`)
    assert.ok(spec.send >= 0 && spec.send <= 0.6, `envío: ${where}`)
    assert.ok([0, 1, 2].includes(spec.priority), `prioridad: ${where}`)
    assert.ok(['ui', 'scroll', 'intro'].includes(spec.bus), `bus: ${where}`)

    let total = 0
    for (const layer of spec.layers) {
      assert.ok(['osc', 'noise'].includes(layer.type), where)
      assert.ok(layer.a >= 0.0015, `ataque sin clic: ${where}`)
      assert.ok(layer.d > 0 && layer.d <= 1.05, `caída: ${where}`)
      assert.ok(layer.delay >= 0 && layer.delay <= 0.35, `retraso: ${where}`)
      assert.ok(layer.gain > 0 && layer.gain <= 0.55, `volumen ${layer.gain}: ${where}`)
      total += layer.gain
      if (layer.type === 'osc') {
        assert.ok(['sine', 'triangle', 'square', 'sawtooth'].includes(layer.wave), where)
        for (const f of layer.f) assert.ok(Number.isFinite(f) && f >= 30 && f <= 12000, `frecuencia ${f}: ${where}`)
      } else {
        assert.ok(layer.filter, `el ruido necesita filtro: ${where}`)
      }
      if (layer.filter) {
        assert.ok(['lowpass', 'highpass', 'bandpass'].includes(layer.filter.type), where)
        for (const f of layer.filter.f) assert.ok(f >= 40 && f <= 16000, `filtro ${f}: ${where}`)
        assert.ok(layer.filter.q > 0 && layer.filter.q <= 12, where)
      }
      if (layer.type === 'osc') {
        assert.ok(Number.isInteger(layer.steps) && layer.steps >= 0 && layer.steps <= 6, where)
      }
    }
    // Suma de picos (el peor caso, todas las capas alineadas) con margen para el limitador.
    assert.ok(total <= 1.05, `suma de volúmenes ${total.toFixed(2)}: ${where}`)

    const length = Math.max(...spec.layers.map(end))
    if (SHORT.has(name)) assert.ok(length <= 0.25, `${name} dura ${length.toFixed(3)} s (mix=${mix})`)
    else if (!LONG.has(name)) assert.ok(length <= 0.7, `${name} dura ${length.toFixed(3)} s`)
    else assert.ok(length <= 1.6, `${name} dura ${length.toFixed(3)} s`)
  }
})

test('los sonidos de bajo valor se pueden descartar y tienen límite de frecuencia', () => {
  for (const name of ['hover', 'hoverCard', 'tick', 'rustle', 'key', 'slider', 'detent', 'lock']) {
    assert.equal(makeSound(name, createRng(1), {}).priority, LOW, name)
    assert.ok(GAPS[name] > 0, `sin límite: ${name}`)
  }
})

test('la misma semilla produce el mismo sonido y variar la semilla lo cambia', () => {
  const a = makeSound('hover', createRng(5), { degree: 7 })
  const b = makeSound('hover', createRng(5), { degree: 7 })
  assert.deepEqual(a, b)
  const variants = new Set(Array.from({ length: 30 }, (_, s) => JSON.stringify(makeSound('hover', createRng(s + 1), { degree: 7 }))))
  assert.ok(variants.size > 20, `solo ${variants.size} variantes de 30`)
})

test('la paleta cambia con la mezcla: programación usa cuadradas, música senos', () => {
  const waves = (mix) => {
    const count = { sine: 0, triangle: 0, square: 0, sawtooth: 0 }
    for (let seed = 1; seed <= 200; seed++) {
      for (const layer of makeSound('release', createRng(seed), { mix }).layers) {
        if (layer.type === 'osc') count[layer.wave]++
      }
    }
    return count
  }
  const music = waves(0.05)
  const code = waves(0.95)
  assert.ok(music.sine > music.square * 5, JSON.stringify(music))
  assert.ok(code.square > code.sine * 0.4 && code.square > music.square * 5, JSON.stringify(code))
})

test('el grado pedido manda en la nota, también en el desafine', () => {
  const freqOf = (degree, seed) => makeSound('detent', createRng(seed), { degree, mix: 0 }).layers[0].f[0]
  for (let seed = 1; seed <= 20; seed++) {
    const f = freqOf(8, seed)
    const centre = noteFreq(8)
    assert.ok(Math.abs(1200 * Math.log2(f / centre)) <= 3.01, `desafine ${seed}`)
  }
  assert.ok(freqOf(12, 1) > freqOf(4, 1) * 2)
})

// ── Qué suena en cada elemento ───────────────────────────────────────────────

test('botones, enlaces y casillas reciben su sonido', () => {
  assert.deepEqual(classify({ tag: 'button' }), { hover: 'hover', press: 'press', click: 'release', change: false })
  assert.equal(classify({ tag: 'a', href: '/code' }).click, 'navigate')
  assert.equal(classify({ tag: 'a', href: 'https://x.es', external: true }).click, 'external')
  assert.equal(classify({ tag: 'a', href: '#github' }).click, 'select')
  assert.equal(classify({ tag: 'button', pressed: false }).click, 'select')
  assert.equal(classify({ tag: 'button', expanded: false }).click, 'open')
  assert.equal(classify({ tag: 'button', expanded: true }).click, 'close')
  assert.equal(classify({ tag: 'summary', open: true }).click, 'close')
  assert.equal(classify({ tag: 'input', type: 'checkbox' }).change, true)
  assert.equal(classify({ tag: 'input', type: 'checkbox' }).click, null)
  assert.equal(classify({ tag: 'div', role: 'switch' }).change, true)
  assert.equal(classify({ tag: 'select' }).change, true)
})

test('los campos de texto y los deslizadores no suenan al hacer clic', () => {
  for (const d of [{ tag: 'input', type: 'email' }, { tag: 'textarea' }, { tag: 'input' }]) {
    assert.deepEqual(classify(d), { hover: 'hover', press: null, click: null, change: false })
  }
  const slider = classify({ tag: 'input', type: 'range' })
  assert.equal(slider.press, 'press')
  assert.equal(slider.click, null)
  assert.equal(classify({ tag: 'div', role: 'slider' }).click, null)
})

test('data-sound manda: silencia o elige la receta', () => {
  const silent = { hover: null, press: null, click: null, change: false }
  assert.deepEqual(classify({ tag: 'button', sound: 'none' }), silent)
  assert.deepEqual(classify({ tag: 'button', disabled: true }), silent)
  assert.equal(classify({ tag: 'button', sound: 'play' }).click, 'play')
  assert.equal(classify({ tag: 'a', href: '/x', sound: 'open' }).click, 'open')
})

test('una tarjeta solo suena al pasar por encima', () => {
  assert.deepEqual(classify({ tag: 'article', hover: 'card' }), {
    hover: 'hoverCard', press: null, click: null, change: false,
  })
  assert.equal(classify({ tag: 'div' }).hover, null)
})

test('las teclas que escriben suenan; las de control, no', () => {
  for (const key of ['a', 'Z', '5', ' ', 'Backspace', 'Delete']) assert.ok(isTyping(key), key)
  for (const key of ['Shift', 'Tab', 'Enter', 'ArrowLeft', 'Escape']) assert.ok(!isTyping(key), key)
})

// ── Mezcla de mundos y posición ──────────────────────────────────────────────

test('a la izquierda de la barra suena programación y a la derecha, música', () => {
  assert.equal(mixAtX(100, 500), 0.9)
  assert.equal(mixAtX(900, 500), 0.1)
  assert.equal(mixAtX(100, 500, 0.5), 1)
  assert.equal(mixAtX(900, 500, -0.5), 0)
  assert.equal(mixFromSplit(1), 0.9)
  assert.equal(mixFromSplit(0), 0.1)
  assert.equal(mixFromSplit(0.5), 0.5)
  assert.equal(worldOf('code'), 'code')
  assert.equal(worldOf('music'), 'music')
  assert.equal(worldOf('home'), 'home')
  assert.equal(worldOf('otra'), 'home')
})

test('el estéreo sigue al puntero y no pasa de lo pedido', () => {
  assert.equal(panAtX(0, 1000), -0.7)
  assert.equal(panAtX(1000, 1000), 0.7)
  assert.equal(panAtX(500, 1000), 0)
  assert.equal(panAtX(5000, 1000), 0.7)
  assert.equal(panAtX(10, 0), 0)
})

// ── Scroll ───────────────────────────────────────────────────────────────────

test('el scroll suena cada cierta distancia, no cada cierto tiempo', () => {
  const tracker = createScrollTracker({ pitch: 100, minGap: 0 })
  tracker.update(0, 0)
  let ticks = 0
  for (let i = 1; i <= 100; i++) {
    ticks += tracker.update(i * 10, i / 100).filter((e) => e.type === 'tick').length
  }
  assert.equal(ticks, 10) // 1000 px / 100 px
  // Parado no suena nada.
  assert.deepEqual(tracker.update(1000, 5), [])
})

test('las notas del scroll suben al bajar y bajan al subir, sin saltos', () => {
  const tracker = createScrollTracker({ pitch: 50, minGap: 0 })
  tracker.update(0, 0)
  const degrees = []
  for (let i = 1; i <= 60; i++) {
    for (const e of tracker.update(i * 50, i * 0.05)) if (e.type === 'tick') degrees.push(e.degree)
  }
  for (let i = 1; i < degrees.length; i++) assert.equal(Math.abs(degrees[i] - degrees[i - 1]), 1)
  for (const degree of degrees) assert.ok(degree >= SCROLL_BASE && degree < SCROLL_BASE + SCROLL_NOTES)
})

test('el scroll respeta el intervalo mínimo y no suena en saltos de restauración', () => {
  const tracker = createScrollTracker({ pitch: 10, minGap: 0.05 })
  tracker.update(0, 0)
  let ticks = 0
  for (let i = 1; i <= 50; i++) ticks += tracker.update(i * 20, i * 0.005).filter((e) => e.type === 'tick').length
  assert.ok(ticks <= 6, `${ticks} notas en 0,25 s`)

  const jump = createScrollTracker({ maxJump: 1500 })
  jump.update(0, 0)
  assert.deepEqual(jump.update(4000, 0.016), [])
  jump.reset()
  assert.deepEqual(jump.update(9000, 1), []) // tras reset, la primera lectura solo fija la posición
})

test('el scroll rápido añade roce y la velocidad queda entre 0 y 1', () => {
  const tracker = createScrollTracker({ pitch: 80, minGap: 0 })
  tracker.update(0, 0)
  const seen = []
  for (let i = 1; i <= 40; i++) seen.push(...tracker.update(i * 120, i * 0.016))
  assert.ok(seen.some((e) => e.type === 'rustle'))
  for (const e of seen) assert.ok(e.velocity >= 0 && e.velocity <= 1)
  assert.ok(seen.filter((e) => e.type === 'tick').length < 40 * 120 / 80, 'en ráfaga suena una de cada dos')
})

// ── Barra ────────────────────────────────────────────────────────────────────

test('la barra cruza muescas con signo y su nota sube hacia programación', () => {
  const bar = createBarTracker({ notch: 0.1 })
  bar.reset(0.5)
  assert.equal(bar.update(0.55, 0.1).crossed, 0)
  assert.equal(bar.update(0.65, 0.2).crossed, 1)
  assert.equal(bar.update(0.42, 0.3).crossed, -2)
  assert.equal(bar.update(0.0, 0.4).crossed, -3) // acotado
  assert.ok(degreeAt(1) > degreeAt(0.5) && degreeAt(0.5) > degreeAt(0))
  assert.equal(degreeAt(-5), degreeAt(0))
  assert.equal(degreeAt(9), degreeAt(1))
})

test('la velocidad de la barra queda entre 0 y 1', () => {
  const bar = createBarTracker()
  bar.reset(0)
  let t = 0
  for (const value of [0.1, 0.9, 0.2, 1, 0.5, 0.5, 0.5]) {
    t += 0.016
    const { speed } = bar.update(value, t)
    assert.ok(speed >= 0 && speed <= 1)
  }
})

// ── Entrada ──────────────────────────────────────────────────────────────────

test('la cama de la intro es solo ruido: un soplo de aire y granos de polvo', () => {
  let previous
  for (let time = 0; time <= 4.8; time += 0.05) {
    const bed = bedAt(timeline(time))
    // Dos capas y ninguna tonal (nada de osciladores que suban de nota).
    assert.deepEqual(Object.keys(bed), ['air', 'dust'])
    for (const layer of Object.values(bed)) {
      for (const value of Object.values(layer)) assert.ok(Number.isFinite(value) && value >= 0, `t=${time}`)
    }
    assert.ok(bed.air.gain <= 0.13, `t=${time}`)
    assert.ok(bed.air.freq >= AIR_FROM - 1e-9 && bed.air.freq <= AIR_TO + 1e-9, `t=${time}`)
    assert.ok(bed.dust.rate <= 30 && bed.dust.level >= 0.3 - 1e-9 && bed.dust.level <= 1 + 1e-9, `t=${time}`)
    if (previous) assert.ok(bed.air.freq >= previous.air.freq - 1e-9, 'el aire solo se abre')
    previous = bed
  }
  // Empieza y acaba en silencio, y en lo más rápido del viaje cae una lluvia de granos.
  for (const time of [0, 4.8]) {
    const bed = bedAt(timeline(time))
    assert.equal(bed.air.gain, 0, `aire en t=${time}`)
    assert.equal(bed.dust.rate, 0, `polvo en t=${time}`)
  }
  assert.ok(bedAt(timeline(1.9)).dust.rate > 20)
})
