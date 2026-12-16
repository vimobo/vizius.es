<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useSplitFrame } from '../composables/useSplitFrame.js'
import { useWorldNav } from '../composables/useWorldNav.js'
import { barX, STOPS } from '../engine/split.js'
import { split } from '../engine/stage.js'
import { t } from '../i18n/index.js'
import { current } from '../music/player.js'
import { createBarTracker, degreeAt } from '../sound/bar.js'
import { sfx } from '../sound/index.js'
import { noiseLoop } from '../sound/loops.js'

// Oculta hasta que la entrada la dibuja.
defineProps({ ready: Boolean })

const bar = ref(null)
const percent = ref(50)
const dragging = ref(false)
const armed = ref(false)
const touched = ref(false)
const { route, go } = useWorldNav()

let grabOffset = 0
let startX = 0
let moved = false

// Sonido: cada muesca que cruza al arrastrarla es una nota (más aguda hacia programación) y su
// velocidad da un siseo continuo.
const notches = createBarTracker()
let swish = null
const stopSwish = () => {
  swish?.stop(0.25)
  swish = null
}
onBeforeUnmount(stopSwish)

const valueText = computed(() =>
  t('bar.value', { code: percent.value, music: 100 - percent.value }),
)

useSplitFrame((value, width, edge) => {
  bar.value.style.transform = `translate3d(${barX(value, width, edge)}px, 0, 0)`
  percent.value = Math.round(value * 100)
  armed.value = split.state.dragging && route.name === 'home' && (value >= 0.85 || value <= 0.15)

  if (split.state.dragging && moved) {
    const info = notches.update(value, performance.now() / 1000)
    if (info.crossed) sfx('detent', { degree: info.degree, velocity: 0.35 + 0.65 * info.speed })
    swish ??= noiseLoop({ type: 'bandpass', q: 0.9 })
    swish?.set({ gain: info.speed * 0.07, freq: 500 + info.speed * 2600 + value * 700 })
  }
})

// Al llegar a los extremos, la barra «se arma»: suena un aviso.
watch(armed, (on) => {
  if (on) sfx('armed')
})

const worldAt = (stop) => (stop === 1 ? 'code' : stop === 0 ? 'music' : 'home')

function onPointerDown(event) {
  if (event.button !== 0) return
  bar.value.setPointerCapture(event.pointerId)
  startX = event.clientX
  grabOffset = event.clientX - split.state.value * window.innerWidth
  moved = false
  dragging.value = true
  split.dragStart()
  notches.reset(split.state.value)
  sfx('grab')
}

function onPointerMove(event) {
  if (!dragging.value) return
  if (!moved && Math.abs(event.clientX - startX) < 4) return
  moved = true
  touched.value = true
  split.dragTo((event.clientX - grabOffset) / window.innerWidth)
}

function onPointerEnd() {
  if (!dragging.value) return
  dragging.value = false
  armed.value = false
  stopSwish()
  const result = split.dragEnd()
  // Un toque sin arrastrar sobre la barra anclada vuelve al inicio.
  if (!moved && route.name !== 'home') go('home')
  else {
    // Si cambia de mundo suena el cambio (lo pone App.vue); si vuelve a su sitio, un golpe seco.
    if (result.world === route.name) sfx('snap')
    go(result.world, result.rest)
  }
}

function onKeydown(event) {
  const current = split.state.target
  const index = STOPS.reduce(
    (best, stop, i) => (Math.abs(stop - current) < Math.abs(STOPS[best] - current) ? i : best),
    0,
  )
  let stop = null

  if (event.key === 'ArrowRight') stop = STOPS[Math.min(index + 1, STOPS.length - 1)]
  else if (event.key === 'ArrowLeft') stop = STOPS[Math.max(index - 1, 0)]
  else if (event.key === 'Home') stop = 0
  else if (event.key === 'End') stop = 1
  else if (event.key === 'Escape') stop = 0.5
  else if ((event.key === 'Enter' || event.key === ' ') && current !== 0.5) {
    stop = current > 0.5 ? 1 : 0
  }
  if (stop === null) return

  event.preventDefault()
  touched.value = true
  // Con el teclado no hay arrastre: una nota por cada parada.
  if (worldAt(stop) === route.name) sfx('detent', { degree: degreeAt(stop), velocity: 0.8 })
  go(worldAt(stop), stop)
}
</script>

<template>
  <div
    ref="bar"
    class="split-bar"
    :class="{
      'is-dragging': dragging,
      'is-armed': armed,
      'is-waiting': !ready,
      'is-docked': route.name !== 'home',
      'has-player': current,
    }"
    role="slider"
    data-sound="none"
    tabindex="0"
    :aria-label="t('bar.label')"
    aria-orientation="horizontal"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="percent"
    :aria-valuetext="valueText"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerEnd"
    @pointercancel="onPointerEnd"
    @lostpointercapture="onPointerEnd"
    @keydown="onKeydown"
  >
    <span class="line"></span>
    <span class="knob">
      <span class="knob-half knob-half--code">‹</span>
      <span class="knob-half knob-half--music">›</span>
    </span>
    <span v-if="route.name === 'home' && (armed || !touched)" class="hint">
      {{ armed ? t('bar.release') : t('bar.drag') }}
    </span>
  </div>
</template>

<style scoped>
.split-bar {
  /* El mando flota sobre la página, pero nunca encima del reproductor. */
  --knob-y: min(76%, calc(100% - var(--player, 0px) - 40px));
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 20;
  width: 56px;
  margin-left: -28px;
  cursor: ew-resize;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  outline: none;
  will-change: transform;
}

.line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 27px;
  width: 2px;
  background: linear-gradient(#fff0, #fff 18%, #fff 82%, #fff0);
  box-shadow:
    -3px 0 12px rgba(41, 115, 255, 0.95),
    3px 0 12px rgba(240, 78, 76, 0.95);
}

.knob {
  position: absolute;
  top: var(--knob-y);
  left: 6px;
  display: flex;
  width: 44px;
  height: 52px;
  margin-top: -26px;
  transition: transform 0.35s cubic-bezier(0.34, 1.6, 0.64, 1);
}

.knob-half {
  display: grid;
  flex: 1;
  place-items: center;
  font: 600 22px/1 var(--font-code);
  background: rgba(3, 4, 10, 0.82);
}

/* Mitad recta para el código, mitad redonda para la música. */
.knob-half--code {
  color: var(--code-bright);
  border: 2px solid var(--code-bright);
  border-right: 0;
}

.knob-half--music {
  color: var(--music-bright);
  border: 2px solid var(--music-bright);
  border-left: 0;
  border-radius: 0 26px 26px 0;
}

.split-bar:hover .knob,
.split-bar:focus-visible .knob,
.is-dragging .knob {
  transform: scale(1.16);
}

.split-bar:focus-visible .knob {
  outline: 2px solid #fff;
  outline-offset: 5px;
}

.is-armed .line {
  box-shadow:
    -6px 0 26px var(--code-bright),
    6px 0 26px var(--music-bright);
}

/* Entrada: la línea se dibuja desde el centro y después salta el mando. */
.line {
  transition: transform 0.9s cubic-bezier(0.7, 0, 0.2, 1);
}

.split-bar.is-waiting {
  visibility: hidden;
}

.is-waiting .line {
  transform: scaleY(0);
}

.split-bar.is-waiting .knob {
  transform: scale(0);
}

.split-bar:not(.is-waiting) .hint {
  animation: hint-in 0.5s 0.9s both;
}

@keyframes hint-in {
  from {
    opacity: 0;
  }
}

.hint {
  position: absolute;
  top: calc(var(--knob-y) + 42px);
  left: 50%;
  padding: 5px 10px;
  font: 500 11px/1 var(--font-code);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
  background: rgba(3, 4, 10, 0.78);
  transform: translateX(-50%);
  pointer-events: none;
}

/* Con el reproductor, debajo del mando no cabe: la ayuda pasa encima. */
.has-player .hint {
  top: calc(var(--knob-y) - 56px);
}

/* Pantallas pequeñas, ya dentro de una sección: la barra queda pegada al borde, asoma medio
   mando y solo se agarra por él, para no quitar sitio ni toques al contenido. */
@media (max-width: 900px), (max-height: 520px) {
  .split-bar.is-docked {
    pointer-events: none;
  }

  .is-docked .knob {
    pointer-events: auto;
  }

  /* Zona de toque algo mayor que lo que asoma. */
  .is-docked .knob::after {
    content: '';
    position: absolute;
    inset: -8px;
  }
}
</style>
