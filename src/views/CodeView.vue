<script setup>
// Sección Programación: el texto se desplaza y el fondo cambia de imagen a su paso.
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AboutBlock from '../components/code/AboutBlock.vue'
import ContactBlock from '../components/code/ContactBlock.vue'
import GithubBlock from '../components/code/GithubBlock.vue'
import ProjectsBlock from '../components/code/ProjectsBlock.vue'
import DemoWindow from '../components/demo/DemoWindow.vue'
import SiteFooter from '../components/SiteFooter.vue'
import { webglFailed } from '../composables/useEngineStatus.js'
import { useImageStage } from '../composables/useImageStage.js'
import { projects } from '../data/catalog.js'
import github from '../data/github.json'
import images from '../data/project-images.json'
import { t } from '../i18n/index.js'
import { resolveMode } from '../lib/demo.js'
import { vReveal } from '../scroll/reveal.js'
import { sfx } from '../sound/index.js'
import { useSmoothScroll } from '../scroll/useSmoothScroll.js'

const SETTLE = 180 // ms quieto antes de cambiar de imagen

const scroller = ref(null)
const content = ref(null)
const frame = ref(null)
const image = shallowRef(github.user.avatar)

useImageStage(frame, image)
const { scrollTo } = useSmoothScroll(scroller, content)

let timer = 0
function show(next) {
  clearTimeout(timer)
  timer = setTimeout(() => (image.value = next), SETTLE)
}
onBeforeUnmount(() => clearTimeout(timer))

const route = useRoute()
const router = useRouter()
let openedHere = false

const demo = computed(() =>
  projects.find((project) => {
    if (project.slug !== route.query.demo) return false
    const mode = resolveMode(project, window.location.protocol)
    return mode === 'iframe' || mode === 'api'
  }),
)

function openDemo(slug) {
  sfx('open')
  openedHere = true
  router.push({ query: { ...route.query, demo: slug } })
}

// Margen para que la vuelta atrás del navegador llegue a la dirección.
const BACK_TIMEOUT = 250
let leaving = 0

function dropDemo() {
  if (!route.query.demo) return
  const query = { ...route.query }
  delete query.demo
  router.replace({ query })
}

function closeDemo() {
  sfx('close')
  if (openedHere) {
    openedHere = false
    router.back()
    // Si se navegó dentro de la demo, ese «atrás» solo deshace su último paso.
    leaving = setTimeout(dropDemo, BACK_TIMEOUT)
    return
  }
  // Se llegó con el enlace directo: basta con quitar la demo de la dirección.
  dropDemo()
}
onBeforeUnmount(() => clearTimeout(leaving))

const PARTS = ['about', 'github', 'projects', 'contact']
const goTo = (part) => scrollTo(content.value.querySelector(`#${part}`))

let jump = 0
onMounted(() => {
  const part = route.hash.slice(1)
  if (PARTS.includes(part)) jump = setTimeout(() => goTo(part), 600)
})
onBeforeUnmount(() => clearTimeout(jump))
</script>

<template>
  <main class="code" data-clip="code">
    <h1 class="sr-only">{{ t('code.heading') }}</h1>

    <div ref="frame" class="frame">
      <img v-if="webglFailed && image" :src="image.thumb" alt="" />
    </div>

    <nav class="parts" :aria-label="t('code.nav.label')">
      <button v-for="part in PARTS" :key="part" type="button" @click="goTo(part)">
        {{ t(`code.nav.${part}`) }}
      </button>
    </nav>

    <div
      ref="scroller"
      class="scroller"
      data-scroller
      tabindex="-1"
      role="region"
      :aria-label="t('home.code')"
    >
      <div ref="content" class="content">
        <AboutBlock @image="show" />
        <GithubBlock @image="show" />
        <ProjectsBlock @image="show" @try="openDemo" />
        <ContactBlock @image="show" />

        <div v-reveal="'rise'" class="end">
          <p>{{ t('code.end.title') }}</p>
          <RouterLink class="end-link end-link--music" to="/music">
            {{ t('code.end.music') }} ♪
          </RouterLink>
          <RouterLink class="end-link" to="/">{{ t('section.back') }}</RouterLink>
        </div>

        <SiteFooter world="code" />
      </div>
    </div>

    <Teleport to="body">
      <DemoWindow
        v-if="demo"
        :key="demo.slug"
        :project="demo"
        :image="images[demo.slug]"
        @close="closeDemo"
      />
    </Teleport>
  </main>
</template>

<style scoped>
.code {
  --top: 112px; /* logotipo, idioma y navegación */
  --column: min(40rem, 52vw);
  --gutter: max(20px, 4vw);
  --screen: calc(100dvh - var(--top) - 16px);
  position: fixed;
  inset: 0;
  z-index: 10;
  font-family: var(--font-code);
}

/* Sombra tras la cabecera para que logotipo y navegación se lean. */
.code::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: calc(var(--top) + 24px);
  background: linear-gradient(rgba(3, 4, 10, 0.92) 55%, transparent);
  pointer-events: none;
}

.scroller {
  position: absolute;
  inset: var(--top) 0 var(--player, 0px);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  outline: none;
  scrollbar-width: thin;
  scrollbar-color: rgba(92, 157, 255, 0.4) transparent;
  /* El contenido se desvanece al salir por arriba. */
  mask-image: linear-gradient(transparent, #000 18px);
}

.content {
  width: var(--column);
  margin-left: var(--gutter);
}

.frame {
  position: absolute;
  top: var(--top);
  right: 64px;
  bottom: 32px;
  left: calc(var(--gutter) + var(--column) + 32px);
  pointer-events: none;
}

.frame img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.parts {
  position: absolute;
  top: 62px;
  left: var(--gutter);
  z-index: 1;
  display: flex;
  gap: 8px;
  max-width: calc(100vw - var(--gutter) - 16px);
  overflow-x: auto;
  scrollbar-width: none;
}

.parts button {
  flex: none;
  min-height: 44px;
  padding: 0 14px;
  font: 500 0.74rem var(--font-code);
  color: var(--text);
  background: rgba(3, 6, 14, 0.85);
  border: 0;
  border-bottom: 2px solid var(--code-bright);
  cursor: pointer;
}

.parts button:hover,
.parts button:focus-visible {
  color: #fff;
  background: var(--code);
  outline: none;
}

.parts button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: -4px;
}

.end {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: center;
  min-height: 42dvh;
  align-content: center;
}

.end p {
  width: 100%;
  margin: 0 0 6px;
  font-size: 1.2rem;
  text-align: center;
}

.end-link {
  display: inline-flex;
  align-items: center;
  min-height: 46px;
  padding: 0 20px;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--text);
  text-decoration: none;
  background: rgba(3, 6, 14, 0.85);
  border: 1px solid var(--code-bright);
}

.end-link--music {
  font-family: var(--font-music);
  color: var(--on-music);
  background: var(--music);
  border: 0;
  border-radius: 99px;
}

/* Móvil y tablet en vertical: imagen arriba, contenido debajo. */
@media (max-width: 900px) and (orientation: portrait) {
  .code {
    --frame: 26dvh;
    --screen: calc(100dvh - var(--top) - var(--frame) - 24px);
  }

  .frame {
    right: var(--dock);
    bottom: auto;
    left: var(--dock);
    height: var(--frame);
  }

  .scroller {
    top: calc(var(--top) + var(--frame) + 8px);
  }

  .content {
    width: auto;
    margin: 0 var(--dock);
  }

  .parts {
    left: var(--dock);
    max-width: calc(100vw - var(--dock) * 2);
  }
}

/* Pantallas pequeñas: el mismo margen a los dos lados. */
@media (max-width: 900px), (max-height: 520px) {
  .code {
    --gutter: var(--dock);
  }

  .frame {
    right: var(--dock);
  }

  /* Una barra de desplazamiento visible restaría ancho solo por la derecha. */
  .scroller {
    scrollbar-width: none;
  }
}

/* Pantallas estrechas: los cuatro apartados caben en una línea. */
@media (max-width: 420px) {
  .parts {
    gap: 4px;
  }

  .parts button {
    padding: 0 9px;
  }
}

@media (max-width: 340px) {
  .parts button {
    padding: 0 7px;
    font-size: 0.68rem;
  }
}

/* Con el reproductor, la imagen cede parte de su alto. */
@media (max-height: 640px) and (orientation: portrait) {
  .code {
    --frame: calc(26dvh - var(--player, 0px) * 0.4);
  }
}

/* Móvil en horizontal: poco alto. */
@media (max-height: 520px) {
  .code {
    --top: 62px;
  }

  .parts {
    top: 12px;
    left: 190px;
    max-width: calc(100vw - var(--dock) - 290px); /* hasta el selector de idioma */
  }

  .parts button {
    padding: 0 8px;
  }
}

@media (max-height: 520px) and (max-width: 640px) {
  .parts {
    left: 150px;
    max-width: calc(100vw - var(--dock) - 250px);
  }
}
</style>
