<script setup>
// Laboratorio de sonido: se abre con `?sonidos` (p. ej. /?sonidos). Sirve para oír cada receta,
// repetirla con otras semillas o mezclas y medirlas todas sin conexión (picos, duración, bordes).
// No se carga si no se pide: es un componente asíncrono (ver App.vue).
import { reactive, ref } from 'vue'
import { getAudio, makeCrushCurve, makeNoise, play, renderSound, sound, unlock } from '../sound/engine.js'
import { makeSound, RECIPE_NAMES } from '../sound/recipes.js'
import { createRng } from '../sound/rng.js'

const state = reactive({ seed: '', mix: 0.5, auto: false, degree: '', world: 'home' })
const report = ref(null)
const busy = ref(false)

const SHORT = new Set(['hover', 'press', 'release', 'tick', 'key', 'slider', 'detent', 'lock', 'select', 'rustle', 'sparkle', 'dust'])
const LONG = new Set(['world', 'resolve', 'stinger1', 'stinger2', 'stinger3'])

function options(extra = {}) {
  const out = { mix: state.auto ? undefined : Number(state.mix), world: state.world, ...extra }
  if (state.seed !== '') out.seed = Number(state.seed)
  if (state.degree !== '') out.degree = Number(state.degree)
  if (out.mix === undefined) delete out.mix
  return out
}

function hit(name, extra) {
  unlock()
  play(name, options(extra))
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function many(name) {
  for (let i = 0; i < 12; i++) {
    hit(name, { seed: undefined, velocity: 0.3 + Math.random() * 0.7, pan: Math.random() * 1.4 - 0.7 })
    await wait(name === 'hover' ? 70 : 260)
  }
}

async function ladder() {
  for (let degree = 5; degree <= 14; degree++) {
    hit('hover', { degree, velocity: 0.8 })
    await wait(75)
  }
  for (let degree = 13; degree >= 5; degree--) {
    hit('hover', { degree, velocity: 0.8 })
    await wait(75)
  }
}

async function scrolling() {
  // Una pasada de scroll: nota por nota, cada vez más rápido y de vuelta.
  const notes = [4, 5, 6, 7, 8, 9, 10, 11, 12, 11, 10, 9, 8, 7, 6, 5, 4]
  for (const [i, degree] of notes.entries()) {
    const velocity = Math.min(1, i / 8)
    hit('tick', { degree, velocity })
    if (i > 10) hit('rustle', { velocity })
    await wait(160 - 110 * velocity)
  }
  hit('lock', { degree: 3 })
}

async function intro() {
  hit('stinger1')
  await wait(900)
  hit('stinger2')
  await wait(900)
  hit('stinger3')
  await wait(1100)
  hit('resolve')
}

// ── Medición sin conexión ───────────────────────────────────────────────────

const RATE = 44100

async function measure(name, seed, mix, world) {
  const offline = new OfflineAudioContext(2, RATE * 2, RATE)
  const out = offline.createGain()
  out.connect(offline.destination)
  const io = { bus: () => out, reverb: null, noise: makeNoise(offline), curve: makeCrushCurve() }
  const spec = makeSound(name, createRng(seed), { mix, world, velocity: 0.8 })
  const begin = 0.01
  renderSound(offline, spec, io, begin)
  const buffer = await offline.startRendering()
  const left = buffer.getChannelData(0)
  const right = buffer.getChannelData(1)
  let peak = 0
  let last = 0
  for (let i = 0; i < left.length; i++) {
    const v = Math.max(Math.abs(left[i]), Math.abs(right[i]))
    if (v > peak) peak = v
    if (v > 0.001) last = i
  }
  const first = Math.floor(begin * RATE)
  let sum = 0
  let crossings = 0
  for (let i = first; i <= last; i++) {
    sum += left[i]
    if (i > first && left[i] * left[i - 1] < 0) crossings++
  }
  const seconds = Math.max((last - first) / RATE, 0.001)
  const edge = Math.max(Math.abs(left[first]), Math.abs(left[last])) / (peak || 1)
  return {
    peak,
    seconds,
    edge, // vale 0 si el sonido empieza y acaba en silencio (sin clics)
    dc: Math.abs(sum / (last - first + 1)) / (peak || 1),
    hz: crossings / (2 * seconds),
    silent: peak < 0.005,
  }
}

async function runReport() {
  busy.value = true
  const rows = []
  for (const name of RECIPE_NAMES) {
    const row = { name, peak: 0, seconds: 0, edge: 0, dc: 0, hzMin: Infinity, hzMax: 0, silent: false, problems: [] }
    for (const world of name === 'world' ? ['home', 'code', 'music'] : ['home']) {
      for (const mix of [0, 0.5, 1]) {
        for (let seed = 1; seed <= 6; seed++) {
          const m = await measure(name, seed * 131, mix, world)
          row.peak = Math.max(row.peak, m.peak)
          row.seconds = Math.max(row.seconds, m.seconds)
          row.edge = Math.max(row.edge, m.edge)
          row.dc = Math.max(row.dc, m.dc)
          row.hzMin = Math.min(row.hzMin, m.hz)
          row.hzMax = Math.max(row.hzMax, m.hz)
          row.silent ||= m.silent
        }
      }
    }
    const limit = SHORT.has(name) ? 0.25 : LONG.has(name) ? 1.6 : 0.7
    if (row.peak > 0.6) row.problems.push('pico alto')
    if (row.silent) row.problems.push('casi mudo')
    if (row.edge > 0.08) row.problems.push('borde (clic)')
    if (row.dc > 0.25) row.problems.push('desplazamiento DC')
    if (row.seconds > limit) row.problems.push('demasiado largo')
    rows.push(row)
  }

  // Coste de crear voces en el hilo principal.
  const offline = new OfflineAudioContext(2, RATE, RATE)
  const out = offline.createGain()
  out.connect(offline.destination)
  const io = { bus: () => out, reverb: null, noise: makeNoise(offline), curve: makeCrushCurve() }
  const t0 = performance.now()
  const runs = 400
  for (let i = 0; i < runs; i++) renderSound(offline, makeSound('release', createRng(i), { mix: (i % 10) / 10 }), io, 0.01 + (i % 50) * 0.01)
  const cost = (performance.now() - t0) / runs

  report.value = { rows, costMs: Number(cost.toFixed(3)), problems: rows.filter((r) => r.problems.length).map((r) => `${r.name}: ${r.problems.join(', ')}`) }
  window.__soundReport = report.value
  busy.value = false
}

// Para inspeccionar desde la consola del navegador (window.__vx).
window.__vx = { play, sound, unlock, getAudio, makeSound, runReport }
</script>

<template>
  <aside class="lab" data-sound="none" aria-label="Laboratorio de sonido">
    <header>
      <strong>Laboratorio de sonido</strong>
      <span :class="sound.running ? 'ok' : 'wait'">{{ sound.muted ? 'silenciado' : sound.running ? 'sonando' : 'pulsa algo para activar' }}</span>
    </header>

    <div class="controls">
      <label>semilla <input v-model="state.seed" data-sound="none" type="number" placeholder="al azar" /></label>
      <label>grado <input v-model="state.degree" data-sound="none" type="number" placeholder="auto" /></label>
      <label>mundo
        <select v-model="state.world" data-sound="none"><option>home</option><option>code</option><option>music</option></select>
      </label>
      <label>mezcla {{ Number(state.mix).toFixed(2) }}
        <input v-model="state.mix" data-sound="none" type="range" min="0" max="1" step="0.05" :disabled="state.auto" />
      </label>
      <label><input v-model="state.auto" data-sound="none" type="checkbox" /> automática (según la barra)</label>
    </div>

    <div class="grid">
      <button v-for="name in RECIPE_NAMES" :key="name" type="button" data-sound="none" @click="hit(name)" @contextmenu.prevent="many(name)">{{ name }}</button>
    </div>
    <p class="hint">Clic: suena una vez. Clic derecho: 12 variantes aleatorias.</p>

    <div class="row">
      <button type="button" data-sound="none" @click="ladder">escalera de hover</button>
      <button type="button" data-sound="none" @click="scrolling">pasada de scroll</button>
      <button type="button" data-sound="none" @click="intro">golpes de la intro</button>
      <button type="button" data-sound="none" :disabled="busy" @click="runReport">{{ busy ? 'midiendo…' : 'medir todo' }}</button>
    </div>

    <div v-if="report" class="report">
      <p :class="report.problems.length ? 'bad' : 'ok'">
        {{ report.problems.length ? `${report.problems.length} con avisos` : 'Todo dentro de los límites' }} · crear una voz cuesta {{ report.costMs }} ms
      </p>
      <ul v-if="report.problems.length"><li v-for="line in report.problems" :key="line">{{ line }}</li></ul>
      <table>
        <thead><tr><th>receta</th><th>pico</th><th>dur. s</th><th>borde</th><th>Hz</th></tr></thead>
        <tbody>
          <tr v-for="row in report.rows" :key="row.name" :class="{ bad: row.problems.length }">
            <td>{{ row.name }}</td><td>{{ row.peak.toFixed(2) }}</td><td>{{ row.seconds.toFixed(2) }}</td><td>{{ row.edge.toFixed(3) }}</td><td>{{ Math.round(row.hzMin) }}–{{ Math.round(row.hzMax) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </aside>
</template>

<style scoped>
.lab {
  position: fixed;
  left: 12px;
  bottom: 12px;
  z-index: 200;
  width: min(440px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  padding: 12px;
  overflow: auto;
  font: 12px/1.4 var(--font-code);
  color: #eef2f8;
  background: rgba(3, 4, 10, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 8px;
}

header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px 10px;
  margin-bottom: 10px;
}

label {
  display: grid;
  gap: 2px;
}

input,
select {
  min-width: 0;
  padding: 4px;
  color: inherit;
  background: #10131c;
  border: 1px solid #333;
}

.grid,
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.row {
  margin-top: 8px;
}

button {
  padding: 6px 8px;
  font: inherit;
  color: inherit;
  background: #1a2133;
  border: 1px solid #3d4c75;
  border-radius: 4px;
  cursor: pointer;
}

button:hover {
  background: #26314d;
}

.hint {
  margin: 6px 0 0;
  opacity: 0.65;
}

.ok {
  color: #7be495;
}

.wait,
.bad {
  color: #ffb36b;
}

table {
  width: 100%;
  margin-top: 6px;
  border-collapse: collapse;
}

th,
td {
  padding: 2px 4px;
  text-align: right;
  border-bottom: 1px solid #222;
}

th:first-child,
td:first-child {
  text-align: left;
}

tr.bad td {
  color: #ffb36b;
}
</style>
