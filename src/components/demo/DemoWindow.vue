<script setup>
// Ventana simulada donde se prueba un proyecto sin salir de la web.
// Usa <dialog>: retiene el foco, se cierra con Escape y bloquea lo que hay detrás.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { paused } from '../../engine/stage.js'
import { locale, t, tr } from '../../i18n/index.js'
import { demoSource, probe, resolveMode, sandboxFor } from '../../lib/demo.js'
import ApiConsole from './ApiConsole.vue'

const SLOW_AFTER = 12000

const props = defineProps({
  project: { type: Object, required: true },
  image: { type: Object, default: null },
})
const emit = defineEmits(['close'])

const dialog = ref(null)
const shell = ref(null)
const status = ref('checking') // checking, loading, slow, ready, down
const view = ref('desktop')
const frameKey = ref(0)
const fullscreen = ref(false)
const copied = ref('')

const mode = computed(() => resolveMode(props.project, window.location.protocol))
const title = computed(() => tr(props.project.title))
const sandbox = computed(() =>
  sandboxFor(props.project.demoUrl, window.location.origin, { self: props.project.self }),
)
const source = computed(() => demoSource(props.project, locale.value))
const canFullscreen = Boolean(document.fullscreenEnabled)
const showFrame = computed(() => mode.value === 'iframe' && !['checking', 'down'].includes(status.value))
const shots = computed(() => props.project.screenshots ?? (props.image ? [props.image.thumb] : []))

let attempt = 0
let slowTimer = 0
let copyTimer = 0

async function start() {
  const current = ++attempt
  clearTimeout(slowTimer)
  status.value = 'checking'
  const up = await probe(props.project)
  if (current !== attempt) return // se recargó o se cerró mientras tanto
  if (!up) status.value = 'down'
  else if (mode.value === 'api') status.value = 'ready'
  else {
    status.value = 'loading'
    slowTimer = setTimeout(() => (status.value = 'slow'), SLOW_AFTER)
  }
}

function onLoad() {
  clearTimeout(slowTimer)
  status.value = 'ready'
}

function reload() {
  frameKey.value += 1 // un iframe nuevo: empieza de cero
  start()
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await shell.value.requestFullscreen()
  } catch {
    // El navegador puede negarlo; la ventana sigue funcionando.
  }
}
const onFullscreen = () => (fullscreen.value = Boolean(document.fullscreenElement))

async function copy(field) {
  try {
    await navigator.clipboard.writeText(props.project.testUser[field])
    copied.value = field
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (copied.value = ''), 1600)
  } catch {
    // Sin permiso para el portapapeles: el texto se puede seleccionar a mano.
  }
}

onMounted(() => {
  dialog.value.showModal()
  paused.value = true // el fondo deja de dibujarse mientras se usa la demo
  document.addEventListener('fullscreenchange', onFullscreen)
  start()
})

onBeforeUnmount(() => {
  attempt += 1
  clearTimeout(slowTimer)
  clearTimeout(copyTimer)
  paused.value = false
  document.removeEventListener('fullscreenchange', onFullscreen)
  dialog.value?.close() // el navegador devuelve el foco a donde estaba
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
})
</script>

<template>
  <dialog
    ref="dialog"
    class="demo"
    :aria-label="t('code.demo.title', { title })"
    @cancel.prevent="emit('close')"
    @click.self="emit('close')"
  >
    <div ref="shell" class="shell" :class="`is-${view}`">
      <header class="bar">
        <h2>{{ title }}</h2>
        <span class="state" :data-status="status" role="status">
          <i aria-hidden="true"></i>{{ t(`code.demo.${status}`) }}
        </span>
        <span class="address">{{ project.address ?? project.demoUrl }}</span>
        <div class="tools">
          <button type="button" :title="t('code.demo.reload')" :aria-label="t('code.demo.reload')" @click="reload">⟳</button>
          <button
            v-if="mode === 'iframe'"
            type="button"
            class="view"
            :aria-pressed="view === 'mobile'"
            @click="view = view === 'mobile' ? 'desktop' : 'mobile'"
          >
            {{ view === 'mobile' ? t('code.demo.desktop') : t('code.demo.mobile') }}
          </button>
          <button
            v-if="canFullscreen"
            type="button"
            :title="t(fullscreen ? 'code.demo.exitFullscreen' : 'code.demo.fullscreen')"
            :aria-label="t(fullscreen ? 'code.demo.exitFullscreen' : 'code.demo.fullscreen')"
            :aria-pressed="fullscreen"
            @click="toggleFullscreen"
          >⛶</button>
          <a :href="source" target="_blank" rel="noopener" :title="t('code.demo.openTab')" :aria-label="t('code.demo.openTab')">↗</a>
          <button type="button" class="close" data-sound="none" autofocus :title="t('code.demo.close')" :aria-label="t('code.demo.close')" @click="emit('close')">✕</button>
        </div>
      </header>

      <p v-if="project.testUser" class="credentials">
        <span>{{ t('code.demo.testUser') }}</span>
        <button type="button" @click="copy('user')">
          {{ t('code.demo.user') }}: <b>{{ project.testUser.user }}</b>
        </button>
        <button type="button" @click="copy('password')">
          {{ t('code.demo.password') }}: <b>{{ project.testUser.password }}</b>
        </button>
        <em aria-live="polite">{{ copied ? t('code.demo.copied') : t('code.demo.copyHint') }}</em>
      </p>

      <div class="stage">
        <div v-if="status === 'down'" class="down">
          <p>{{ t('code.demo.downHelp') }}</p>
          <button type="button" @click="reload">{{ t('code.demo.retry') }}</button>
          <img v-for="shot in shots" :key="shot" :src="shot" :alt="t('code.projects.shot', { title })" />
        </div>
        <ApiConsole v-else-if="mode === 'api' && status === 'ready'" :project="project" />
        <iframe
          v-else-if="showFrame"
          :key="frameKey"
          :src="source"
          :title="title"
          :sandbox="sandbox"
          referrerpolicy="no-referrer"
          @load="onLoad"
        ></iframe>
        <div v-if="status === 'checking' || status === 'loading'" class="spinner" aria-hidden="true">
          <i v-for="n in 5" :key="n" :style="{ '--n': n }"></i>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.demo {
  width: min(1180px, 94vw);
  max-width: none;
  height: min(800px, 90dvh);
  max-height: none;
  padding: 0;
  font-family: var(--font-code);
  color: var(--text);
  background: transparent;
  border: 0;
}

.demo::backdrop {
  background: rgba(0, 0, 0, 0.82);
}

.demo[open] {
  animation: open 0.35s steps(7);
}

.shell {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: #05070f;
  border: 1px solid var(--code-bright);
}

.bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px 6px 6px 14px;
  background: rgba(92, 157, 255, 0.14);
}

h2 {
  margin: 0;
  overflow: hidden;
  font-size: 0.9rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.state {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  white-space: nowrap;
}

.state i {
  width: 9px;
  height: 9px;
  background: #cfe0ff;
  animation: blink 0.9s steps(1) infinite;
}

.state[data-status='ready'] i {
  background: #44e08a;
  animation: none;
}

.state[data-status='down'] i {
  background: #ff4d5a;
  animation: none;
}

.address {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 0.72rem;
  white-space: nowrap;
  text-overflow: ellipsis;
  opacity: 0.65;
}

.tools {
  display: flex;
  gap: 4px;
  margin-left: auto;
}

button,
a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0 10px;
  font: 500 0.82rem var(--font-code);
  color: var(--text);
  text-decoration: none;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.16);
  cursor: pointer;
}

button:hover,
a:hover,
button[aria-pressed='true'] {
  background: rgba(92, 157, 255, 0.28);
}

button:focus-visible,
a:focus-visible {
  outline: 2px solid #fff;
  outline-offset: -4px;
}

.credentials {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 8px 14px;
  font-size: 0.74rem;
  border-bottom: 1px solid rgba(92, 157, 255, 0.25);
}

.credentials b {
  margin-left: 6px;
  color: var(--code-alt);
  user-select: all;
}

.credentials em {
  font-style: normal;
  opacity: 0.65;
}

.stage {
  position: relative;
  display: flex;
  flex: 1;
  justify-content: center;
  min-height: 0;
  background: #000;
}

.stage > :deep(.console) {
  width: 100%;
  background: #05070f;
}

iframe {
  width: 100%;
  height: 100%;
  background: #fff;
  border: 0;
  transition: width 0.3s steps(6);
}

/* Vista móvil: el ancho de un teléfono, centrado. */
.is-mobile iframe {
  width: min(390px, 100%);
  border-inline: 8px solid #11162a;
}

.spinner {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  pointer-events: none;
}

.spinner i {
  width: 14px;
  height: 14px;
  background: var(--code-bright);
  animation: pulse 1s steps(3) infinite alternate;
  animation-delay: calc(var(--n) * -0.18s);
}

.down {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 24px;
  overflow: auto;
  text-align: center;
}

.down p {
  max-width: 46ch;
  margin: 0;
  line-height: 1.6;
}

.down img {
  max-width: min(640px, 100%);
  height: auto;
}

/* Móvil: a pantalla completa, sin selector de vista. */
@media (max-width: 640px), (max-height: 520px) {
  .demo {
    width: 100vw;
    height: 100dvh;
    margin: 0;
  }

  .shell {
    border: 0;
    padding-bottom: env(safe-area-inset-bottom);
  }

  .bar {
    flex-wrap: wrap;
    gap: 4px 10px;
  }

  .address,
  .view,
  .credentials em {
    display: none;
  }
}

@keyframes open {
  from {
    opacity: 0;
    transform: scale(0.86, 0.08);
  }
}

@keyframes blink {
  50% {
    opacity: 0.2;
  }
}

@keyframes pulse {
  to {
    opacity: 0.15;
    transform: scale(0.6);
  }
}
</style>
