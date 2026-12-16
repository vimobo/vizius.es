<script setup>
// En el móvil invita, una sola vez, a jugar con las partículas: sin un puntero a la vista es
// fácil no descubrirlo. Se quita con su botón, jugando un poco o al cambiar de página.
// Con ?pista vuelve a salir, para probarlo.
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { webglFailed } from '../composables/useEngineStatus.js'
import { useIntro } from '../composables/useIntro.js'
import { STEP_DONE } from '../engine/intro.js'
import { reducedMotion } from '../engine/stage.js'
import { t } from '../i18n/index.js'
import { immersive } from '../music/immersive.js'
import { enableSound } from '../sound/index.js'

const KEY = 'vx-play-hint'
const DELAY = 900 // ms después de la entrada
const PLAYED = 260 // px de recorrido del dedo que ya cuentan como haberlo descubierto
const DOTS = 14

const small = window.matchMedia(
  '(pointer: coarse) and (max-width: 900px), (pointer: coarse) and (max-height: 520px)',
)
const forced = new URLSearchParams(window.location.search).has('pista')

function seen() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

// Con movimiento reducido las partículas no responden: no habría nada que probar.
let pending = !reducedMotion && small.matches && (forced || !seen())

const visible = ref(false)
const step = useIntro()
const route = useRoute()
let timer = 0
let last = null
let travelled = 0

const mark = (event) => (last = { id: event.pointerId, x: event.clientX, y: event.clientY })

// Suma lo que recorre el dedo apoyado; al desplazar la página el navegador lo corta enseguida.
function onMove(event) {
  if (!event.buttons) return
  if (last?.id === event.pointerId) {
    travelled += Math.hypot(event.clientX - last.x, event.clientY - last.y)
  }
  mark(event)
  if (travelled > PLAYED) dismiss(true)
}

function stopListening() {
  clearTimeout(timer)
  window.removeEventListener('pointerdown', mark)
  window.removeEventListener('pointermove', onMove)
}

// `engaged`: el visitante tocó el botón o jugó con las partículas. El aviso promete sonido y ese
// gesto lo activa (aunque lo hubiera silenciado antes). Si solo se cambia de página, no.
function dismiss(engaged = false) {
  if (engaged) enableSound()
  pending = false
  visible.value = false
  stopListening()
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // Sin almacenamiento volverá a salir en la próxima visita.
  }
}

watch(
  () => step.value >= STEP_DONE,
  (ready) => {
    if (!ready || !pending) return
    timer = setTimeout(() => {
      visible.value = true
      window.addEventListener('pointerdown', mark, { passive: true })
      window.addEventListener('pointermove', onMove, { passive: true })
    }, DELAY)
  },
  { immediate: true },
)

watch(
  () => route.name,
  (name, before) => {
    // La primera ruta que llega al arrancar no es un cambio de página.
    if (before && visible.value) dismiss()
  },
)

onBeforeUnmount(stopListening)
</script>

<template>
  <Transition name="play-hint">
    <aside
      v-if="visible && !webglFailed && !immersive.active"
      class="play-hint"
      role="dialog"
      aria-labelledby="play-hint-title"
    >
      <!-- Un dedo que pasa y aparta las partículas: cuadradas y azules, redondas y rojas. -->
      <div class="demo" aria-hidden="true">
        <i v-for="n in DOTS" :key="n" :style="{ '--i': n - 1 }"></i>
        <b></b>
      </div>
      <div class="text">
        <h2 id="play-hint-title">{{ t('playHint.title') }}</h2>
        <p class="sound">
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false">
            <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" />
            <path d="M15.2 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.4 7.4 0 0 1 0 10.4" />
          </svg>
          {{ t('playHint.sound') }}
        </p>
      </div>
      <button type="button" data-sound="none" @click="dismiss(true)">{{ t('playHint.ok') }}</button>
    </aside>
  </Transition>
</template>

<style scoped>
.play-hint {
  --loop: 2.2s;
  position: fixed;
  right: var(--dock, 24px);
  bottom: calc(max(14px, env(safe-area-inset-bottom)) + var(--player, 0px));
  left: var(--dock, 24px);
  z-index: 44;
  display: grid;
  gap: 12px;
  justify-items: center;
  max-width: 360px;
  margin: 0 auto;
  padding: 16px 18px;
  font-family: system-ui, 'Segoe UI', sans-serif;
  text-align: center;
  background:
    linear-gradient(rgba(5, 6, 13, 0.95), rgba(5, 6, 13, 0.95)) padding-box,
    linear-gradient(100deg, var(--code-bright), var(--music-bright)) border-box;
  border: 2px solid transparent;
  /* Recto por el lado del código y redondo por el de la música, como el mando de la barra. */
  border-radius: 4px 26px 26px 4px;
  box-shadow: 0 14px 44px rgba(0, 0, 0, 0.6);
}

h2 {
  margin: 0;
  font-size: 1.02rem;
}

.sound {
  margin: 6px 0 0;
  font-size: 0.8rem;
  line-height: 1.35;
  color: rgba(238, 242, 248, 0.7);
}

/* El altavoz va dentro de la frase, como una palabra más. */
.sound svg {
  margin-right: 5px;
  vertical-align: -3px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
}

button {
  width: 100%;
  min-height: 44px;
  font: 700 0.86rem system-ui, 'Segoe UI', sans-serif;
  color: #05060d;
  background: #fff;
  border: 0;
  border-radius: 2px 22px 22px 2px;
  cursor: pointer;
}

button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}

.demo {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 190px;
  height: 30px;
}

.demo i {
  width: 6px;
  height: 6px;
  background: var(--code-bright);
  animation: part var(--loop) ease-out infinite;
  /* Cada punto salta cuando el dedo llega a su altura. */
  animation-delay: calc(var(--i) * var(--loop) * 0.8 / 13);
  --jump: -11px;
}

.demo i:nth-child(even) {
  --jump: 11px;
}

.demo i:nth-child(n + 8) {
  background: var(--music-bright);
  border-radius: 50%;
}

.demo b {
  position: absolute;
  top: 7px;
  left: -5px;
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  box-shadow:
    0 0 0 6px rgba(255, 255, 255, 0.16),
    0 0 20px 4px rgba(255, 255, 255, 0.5);
  animation: swipe var(--loop) linear infinite;
}

@keyframes swipe {
  0% {
    opacity: 0;
    transform: translateX(0);
  }
  8%,
  72% {
    opacity: 1;
  }
  80%,
  100% {
    opacity: 0;
    transform: translateX(184px);
  }
}

@keyframes part {
  10% {
    transform: translateY(var(--jump)) scale(1.5);
  }
  45% {
    transform: none;
  }
}

.play-hint-enter-active,
.play-hint-leave-active {
  transition:
    transform 0.45s cubic-bezier(0.2, 0.9, 0.25, 1.1),
    opacity 0.45s;
}

.play-hint-enter-from,
.play-hint-leave-to {
  opacity: 0;
  transform: translateY(40px) scale(0.94);
}

/* Móvil en horizontal: poco alto, en una fila. */
@media (max-height: 520px) {
  .play-hint {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    max-width: 460px;
    padding: 10px 14px;
    text-align: left;
  }

  .demo {
    display: none;
  }

  button {
    width: auto;
    padding: 0 20px;
  }
}
</style>
