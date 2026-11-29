<script setup>
// Lo que acompaña al reproductor en pantalla completa: título, salida y atajos de teclado.
// Los controles se esconden tras unos segundos quietos y vuelven al mover o tocar.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { formatDate, t } from '../../i18n/index.js'
import { exit } from '../../music/immersive.js'
import { current, player, seek, toggle } from '../../music/player.js'

const IDLE_AFTER = 3500
const SKIP = 5 // segundos

const leave = ref(null)
let timer = 0

function awake() {
  clearTimeout(timer)
  document.documentElement.classList.remove('is-idle')
  timer = setTimeout(() => {
    // Quien navega con teclado no pierde de vista lo que tiene enfocado.
    if (document.querySelector('.player :focus-visible, .immersive :focus-visible')) return awake()
    document.documentElement.classList.add('is-idle')
  }, IDLE_AFTER)
}

function onKey(event) {
  awake()
  if (event.key === 'Escape') return exit()
  // Un control enfocado ya usa estas teclas para lo suyo.
  if (event.target.closest?.('button, a, input, [role=slider]')) return
  if (event.key === ' ') {
    event.preventDefault()
    toggle()
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    const delta = event.key === 'ArrowLeft' ? -SKIP : SKIP
    if (player.duration) seek((player.time + delta) / player.duration)
  }
}

const EVENTS = ['pointermove', 'pointerdown', 'focusin']

onMounted(() => {
  for (const name of EVENTS) window.addEventListener(name, awake, { passive: true })
  window.addEventListener('keydown', onKey)
  leave.value.focus({ preventScroll: true })
  awake()
})

onBeforeUnmount(() => {
  clearTimeout(timer)
  for (const name of EVENTS) window.removeEventListener(name, awake)
  window.removeEventListener('keydown', onKey)
  document.documentElement.classList.remove('is-idle')
})
</script>

<template>
  <section class="immersive" :aria-label="t('player.immersive')">
    <button ref="leave" type="button" class="leave" @click="exit">
      ✕ <span>{{ t('player.exitFullscreen') }}</span>
    </button>
    <div v-if="current" :key="current.slug" class="title">
      <p class="rotate">⟳ {{ t('player.rotate') }}</p>
      <h2>{{ current.title }}</h2>
      <p>VIZIUS_X · {{ formatDate(current.date) }}</p>
    </div>
  </section>
</template>

<style scoped>
.immersive {
  position: fixed;
  inset: 0;
  z-index: 31;
  font-family: var(--font-music);
  pointer-events: none; /* el puntero sigue apartando las partículas */
}

.leave {
  position: absolute;
  top: max(14px, env(safe-area-inset-top));
  right: max(14px, env(safe-area-inset-right));
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 18px;
  font: 700 0.76rem var(--font-music);
  color: var(--text);
  background: rgba(10, 2, 4, 0.82);
  border: 1px solid rgba(240, 78, 76, 0.55);
  border-radius: 99px;
  cursor: pointer;
  pointer-events: auto;
}

.leave:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.title {
  position: absolute;
  right: 16px;
  bottom: calc(var(--player) + 12px);
  left: 16px;
  text-align: center;
  text-shadow:
    0 0 14px #030308,
    0 0 5px #030308;
  animation: arrive 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
}

h2 {
  margin: 0 0 4px;
  font-size: clamp(1.4rem, 4vw, 2.8rem);
  line-height: 1.2;
  overflow-wrap: anywhere;
}

p {
  margin: 0;
  font-size: 0.8rem;
  color: var(--music-soft);
}

/* Solo en un móvil que sigue en vertical: no todos dejan que la web lo gire. */
.rotate {
  display: none;
  margin-bottom: 10px;
  color: var(--text);
}

@media (orientation: portrait) and (pointer: coarse) and (max-width: 599px) {
  .rotate {
    display: block;
  }
}

.leave,
.title {
  transition:
    opacity 0.6s,
    visibility 0.6s;
}

:global(html.is-idle .immersive .leave),
:global(html.is-idle .immersive .title) {
  visibility: hidden;
  opacity: 0;
}

@keyframes arrive {
  from {
    opacity: 0;
    filter: blur(10px);
    transform: translateY(16px);
  }
}

@media (max-height: 520px) {
  .title p:not(.rotate) {
    display: none;
  }

  h2 {
    font-size: 1.1rem;
  }
}
</style>
