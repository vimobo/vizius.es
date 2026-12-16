<script setup>
import { defineAsyncComponent, watch, watchEffect } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import IntroSkip from './components/IntroSkip.vue'
import LangSwitch from './components/LangSwitch.vue'
import DownloadNotice from './components/music/DownloadNotice.vue'
import ImmersiveView from './components/music/ImmersiveView.vue'
import MiniPlayer from './components/music/MiniPlayer.vue'
import PlayHint from './components/PlayHint.vue'
import SoundToggle from './components/SoundToggle.vue'
import SplitBar from './components/SplitBar.vue'
import StageCanvas from './components/StageCanvas.vue'
import StatsOverlay from './components/StatsOverlay.vue'
import WordMark from './components/WordMark.vue'
import { useIntro } from './composables/useIntro.js'
import { useWorldClip } from './composables/useWorldClip.js'
import { restFor } from './composables/useWorldNav.js'
import seo from './data/seo.json'
import { STEP_BAR, STEP_NAME, STEP_PANELS } from './engine/intro.js'
import { split } from './engine/stage.js'
import { locale } from './i18n/index.js'
import { pageMeta } from './lib/seo.js'
import { exit, immersive } from './music/immersive.js'
import { applyMeta } from './seo.js'
import { sfx } from './sound/index.js'
import { worldOf } from './sound/mix.js'

// El laboratorio de sonido (?sonidos) solo se descarga si se pide.
const SoundLab = defineAsyncComponent(() => import('./components/SoundLab.vue'))
const showLab = new URLSearchParams(window.location.search).has('sonidos')

const route = useRoute()
const step = useIntro()
const clipView = useWorldClip()
const showStats = new URLSearchParams(window.location.search).has('stats')
let first = true

// Título, descripción y direcciones de la página que se está viendo.
watchEffect(() => applyMeta(pageMeta(seo, route.name, locale.value, route.query.lang)))

watch(
  () => route.name,
  (name) => {
    if (name !== 'music') exit()
    split.settle(restFor(name), { immediate: first })
    // Al moverse entre mundos suena su cambio; la primera carga la cubre la entrada.
    if (!first) sfx('world', { world: worldOf(name), mix: name === 'code' ? 0.9 : name === 'music' ? 0.1 : 0.5 })
    first = false
  },
  { immediate: true },
)
</script>

<template>
  <StageCanvas />
  <RouterView v-slot="{ Component, route: current }">
    <Transition name="view" @before-enter="clipView">
      <component :is="Component" :key="current.name" />
    </Transition>
  </RouterView>
  <SplitBar :ready="step >= STEP_BAR" />
  <WordMark :compact="route.name !== 'home'" :revealed="step >= STEP_NAME" />
  <LangSwitch :ready="step >= STEP_PANELS" />
  <SoundToggle :ready="step >= STEP_PANELS" />
  <ImmersiveView v-if="immersive.active" />
  <MiniPlayer />
  <DownloadNotice />
  <PlayHint />
  <IntroSkip v-if="step < STEP_PANELS" />
  <StatsOverlay v-if="showStats" />
  <SoundLab v-if="showLab" />
</template>
