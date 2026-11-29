<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useIntro } from '../composables/useIntro.js'
import { useSplitFrame } from '../composables/useSplitFrame.js'
import { useWorldNav } from '../composables/useWorldNav.js'
import { STEP_PANELS } from '../engine/intro.js'
import { intro, pointer, reducedMotion, split, ticker } from '../engine/stage.js'
import profile from '../data/profile.json'
import seo from '../data/seo.json'
import { locale, t, tr } from '../i18n/index.js'

const OPEN_AT = 0.64 // fracción de pantalla a partir de la que se muestra el detalle

const worlds = computed(() =>
  ['code', 'music'].map((id) => {
    const fields = Object.entries(profile.worlds[id]).map(([key, value]) => [key, tr(value)])
    return { id, ...Object.fromEntries(fields) }
  }),
)
const open = ref({ code: false, music: false })
const panels = {}
const { go } = useWorldNav()
const step = useIntro()

// El texto se desvanece cuando su lado se queda sin sitio.
const fade = (share) => Math.min(1, Math.max(0, (share - 0.2) / 0.2))

// Ancho del título y subtítulo de cada panel; solo cambia con el ancho de ventana.
const textWidth = {}
let measuredFor = 0

function measure() {
  for (const id of ['code', 'music']) {
    const texts = panels[id].querySelectorAll('h2 span, .tagline span')
    textWidth[id] = Math.max(...[...texts].map((el) => el.offsetWidth))
  }
}

useSplitFrame((value, width) => {
  if (measuredFor !== width) {
    measuredFor = width
    measure()
  }
  const center = { code: (value * width) / 2, music: ((1 + value) * width) / 2 }
  const share = { code: value, music: 1 - value }
  for (const id of ['code', 'music']) {
    // En el lado estrecho el título encoge para no quedar cortado por la barra.
    const scale = Math.min(1, Math.max(0.5, (share[id] * width - 14) / textWidth[id]))
    panels[id].style.transform =
      `translate3d(${center[id]}px, 0, 0) translate(-50%, -50%) scale(${scale})`
    panels[id].style.opacity = fade(share[id])
    const isOpen = share[id] >= OPEN_AT
    if (open.value[id] !== isOpen) open.value[id] = isOpen
  }
})

// Con otro idioma cambian los anchos de los textos: hay que volver a medirlos.
watch(locale, async () => {
  await nextTick()
  measuredFor = 0
  split.refresh()
})

// Cada panel se centra con todo su contenido, también el que aún no se ve, así que el más alto
// dejaría su título más arriba. En pantallas pequeñas (CSS) el panel plegado baja esa
// diferencia y los dos títulos entran alineados; al desplegarse sube a su sitio.
const aligned = ref(false) // la primera colocación no se anima

function align() {
  const shortest = Math.min(panels.code.offsetHeight, panels.music.offsetHeight)
  for (const panel of [panels.code, panels.music]) {
    panel.style.setProperty('--rest', `${(panel.offsetHeight - shortest) / 2}px`)
    // Si un título encoge para caber, lo hace sin moverse de su altura.
    panel.style.setProperty('--title', `${panel.querySelector('h2').offsetHeight / 2}px`)
  }
}

let sizes
let settle = 0
onMounted(() => {
  align()
  // Cambian de alto al girar el móvil, cambiar de idioma o cargar la tipografía.
  sizes = new ResizeObserver(align)
  sizes.observe(panels.code)
  sizes.observe(panels.music)
  settle = requestAnimationFrame(() => (settle = requestAnimationFrame(() => (aligned.value = true))))
})
onBeforeUnmount(() => {
  sizes?.disconnect()
  cancelAnimationFrame(settle)
})

// En escritorio la barra se inclina un poco hacia donde apunta el ratón.
let stopHover
onMounted(() => {
  if (!pointer.fine || reducedMotion) return
  stopHover = ticker.add(() => {
    const active =
      intro.done && pointer.inside && !split.state.dragging && split.state.target === 0.5
    split.setBias(active ? (0.5 - pointer.x) * 0.08 : 0)
  })
})
onBeforeUnmount(() => stopHover?.())
</script>

<template>
  <main class="home" :class="{ 'is-waiting': step < STEP_PANELS, 'is-aligned': aligned }">
    <h1 class="sr-only">{{ t('home.heading') }}</h1>
    <!-- Presenta la web a quien no ve el diseño: lectores de pantalla y buscadores. -->
    <p class="sr-only">{{ tr(seo.pages.home.description) }}</p>

    <div
      v-for="world in worlds"
      :key="world.id"
      class="side"
      :data-clip="world.id"
    >
      <section
        :ref="(el) => (panels[world.id] = el)"
        class="panel"
        :class="[`panel--${world.id}`, { 'is-open': open[world.id] }]"
      >
        <h2><span>{{ world.title }}</span></h2>
        <p class="tagline"><span>{{ world.tagline }}</span></p>
        <div class="details">
          <p class="detail summary" style="--i: 0">{{ world.summary }}</p>
          <ul class="detail tags" style="--i: 1">
            <li v-for="tag in world.tags" :key="tag">{{ tag }}</li>
          </ul>
          <button type="button" class="detail enter" style="--i: 2" @click="go(world.id)">
            {{ world.action }}
          </button>
        </div>
      </section>
    </div>

    <nav class="corners" :aria-label="t('home.sections')">
      <RouterLink class="corner corner--code" to="/code">&lt;/&gt; {{ t('home.code') }}</RouterLink>
      <RouterLink class="corner corner--music" to="/music">{{ t('home.music') }} ♪</RouterLink>
    </nav>
  </main>
</template>

<style scoped>
.home,
.side {
  position: fixed;
  inset: 0;
  pointer-events: none;
}

.home {
  z-index: 10;
}

.panel {
  position: absolute;
  top: 55%;
  left: 0;
  width: min(440px, calc(70vw - 48px));
  text-align: center;
  pointer-events: auto;
  isolation: isolate;
}

/* Sombra suave para que el texto se lea sobre las partículas. */
.panel::before {
  content: '';
  position: absolute;
  inset: -28% -18%;
  z-index: -1;
  background: radial-gradient(closest-side, rgba(2, 3, 10, 0.86), rgba(2, 3, 10, 0.55) 55%, transparent);
  pointer-events: none;
}

h2 {
  margin: 0;
  font-size: clamp(1.35rem, 4.8vw, 3.4rem);
  line-height: 1.15;
}

.panel--code h2 {
  font-family: var(--font-code);
  font-weight: 700;
  letter-spacing: -0.04em;
  color: #eef4ff;
  text-shadow: 0 0 22px rgba(92, 157, 255, 0.75);
}

.panel--music h2 {
  font-family: var(--font-music);
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #fff1f1;
  text-shadow: 0 0 26px rgba(240, 78, 76, 0.85);
}

.tagline {
  max-width: calc(50vw - 20px);
  margin: 8px auto 0;
  line-height: 1.6;
  text-wrap: balance;
  font-size: clamp(0.68rem, 1.5vw, 0.85rem);
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.panel--code .tagline {
  color: var(--code-alt);
  font-family: var(--font-code);
}

.panel--music .tagline {
  color: var(--music-soft);
  font-family: var(--font-music);
}

.summary {
  margin: 20px auto 0;
  max-width: 36ch;
  font-size: clamp(0.86rem, 1.6vw, 1rem);
  line-height: 1.6;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}

.tags li {
  padding: 6px 10px;
  font-size: 0.76rem;
  background: rgba(3, 4, 10, 0.65);
}

.panel--code .tags li {
  font-family: var(--font-code);
  border: 1px solid rgba(92, 157, 255, 0.55);
}

.panel--music .tags li {
  border: 1px solid rgba(240, 78, 76, 0.55);
  border-radius: 99px;
}

.enter {
  margin-top: 22px;
  min-height: 46px;
  padding: 0 22px;
  font-size: 0.85rem;
  font-weight: 700;
  color: #fff;
  border: 0;
  cursor: pointer;
}

.panel--code .enter {
  font-family: var(--font-code);
  background: var(--code);
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));
}

.panel--music .enter {
  font-family: var(--font-music);
  color: var(--on-music);
  background: var(--music);
  border-radius: 99px;
}

.enter:focus-visible {
  filter: brightness(1.35);
  outline: 2px solid #fff;
  outline-offset: -6px;
}

/* Revelado: a saltos en programación, fluido en música. */
.detail {
  visibility: hidden;
  opacity: 0;
  transition-property: opacity, transform, visibility;
  transition-delay: calc(var(--i) * 80ms);
}

.panel--code .detail {
  transform: translateX(-24px);
  transition-duration: 0.3s;
  transition-timing-function: steps(5, end);
}

.panel--music .detail {
  transform: translateY(26px) scale(0.94);
  transition-duration: 0.7s;
  transition-timing-function: cubic-bezier(0.2, 0.9, 0.25, 1.15);
}

.panel.is-open .detail {
  visibility: visible;
  opacity: 1;
  transform: none;
}

/* Entrada: el título se escribe en programación y se enfoca en música. */
.side,
.corners {
  transition:
    opacity 0.7s,
    visibility 0.7s;
}

.is-waiting .side,
.is-waiting .corners {
  visibility: hidden;
  opacity: 0;
  transition: none;
}

.panel--code h2,
.panel--code .tagline {
  clip-path: inset(-30% -10%);
  transition: clip-path 0.7s steps(12, end);
}

.panel--code .tagline {
  transition-delay: 0.25s;
}

.is-waiting .panel--code h2,
.is-waiting .panel--code .tagline {
  clip-path: inset(-30% 100% -30% -10%);
  transition: none;
}

.panel--music h2,
.panel--music .tagline {
  transition:
    filter 0.9s,
    transform 0.9s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.9s;
}

.panel--music .tagline {
  transition-delay: 0.2s;
}

.is-waiting .panel--music h2,
.is-waiting .panel--music .tagline {
  opacity: 0;
  filter: blur(14px);
  transform: translateY(18px);
  transition: none;
}

.corners {
  position: absolute;
  right: 0;
  bottom: calc(max(12px, env(safe-area-inset-bottom)) + var(--player, 0px));
  left: 0;
  display: flex;
  justify-content: space-between;
  padding: 0 16px;
}

.corner {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  font-size: 0.78rem;
  color: inherit;
  text-decoration: none;
  background: rgba(3, 4, 10, 0.7);
  pointer-events: auto;
}

.corner--code {
  font-family: var(--font-code);
  border-left: 2px solid var(--code-bright);
}

.corner--music {
  font-family: var(--font-music);
  border-right: 2px solid var(--music-bright);
  border-radius: 99px 0 0 99px;
}

/* Móvil y tablet: los dos títulos entran a la misma altura (ver `align`). */
@media (max-width: 900px), (max-height: 520px) {
  .panel {
    transform-origin: 50% var(--title, 50%);
    translate: 0 var(--rest, 0px);
  }

  .panel.is-open {
    translate: 0 0;
  }

  .is-aligned .panel {
    transition: translate 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
}

/* Móvil en horizontal: poco alto. */
@media (max-height: 520px) {
  .panel {
    top: 62%;
  }

  .summary,
  .tags {
    display: none;
  }

  .enter {
    margin-top: 12px;
  }
}
</style>
