<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { webglFailed } from '../composables/useEngineStatus.js'
import { useSplitFrame } from '../composables/useSplitFrame.js'
import {
  audio,
  immersive,
  intro,
  paused,
  picture,
  pointer,
  reducedMotion,
  split,
  stats,
  ticker,
} from '../engine/stage.js'

const LOAD_LIMIT = 6000 // ms: si el motor tarda más, se muestra la web sin entrada

const canvas = ref(null)
const fallback = ref(null)

let engine = null
let stopFrames = null
let observer = null
let unmounted = false

onMounted(async () => {
  const impatience = setTimeout(() => intro.finish(), LOAD_LIMIT)
  try {
    // El motor se carga aparte para que el texto aparezca cuanto antes.
    const { Engine } = await import('../engine/Engine.js')
    if (unmounted) return
    engine = new Engine(canvas.value, {
      split,
      pointer,
      stats,
      intro,
      picture,
      audio,
      immersive,
      reducedMotion,
    })
    await engine.prepare()
    if (unmounted) return
    if (import.meta.env.DEV) Object.assign(window, { __engine: engine, __intro: intro })
    stopFrames = ticker.add((dt, raw) => {
      if (!paused.value) engine.frame(dt, raw)
    })
    observer = new ResizeObserver(() => engine.resize())
    observer.observe(canvas.value)
    intro.start()
  } catch (error) {
    console.warn('No se pudo iniciar WebGL; se muestra el fondo estático.', error)
    webglFailed.value = true
    intro.finish()
  } finally {
    clearTimeout(impatience)
  }
})

// Fondo estático por si no hay WebGL.
useSplitFrame((value) => {
  if (fallback.value) fallback.value.style.clipPath = `inset(0 ${(1 - value) * 100}% 0 0)`
})

onBeforeUnmount(() => {
  unmounted = true
  stopFrames?.()
  observer?.disconnect()
  engine?.dispose()
})
</script>

<template>
  <div class="stage" aria-hidden="true">
    <div v-show="webglFailed" class="stage-fallback stage-fallback--music"></div>
    <div v-show="webglFailed" ref="fallback" class="stage-fallback stage-fallback--code"></div>
    <canvas v-show="!webglFailed" ref="canvas" class="stage-canvas"></canvas>
  </div>
</template>

<style scoped>
.stage,
.stage-canvas,
.stage-fallback {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.stage {
  position: fixed;
}

.stage-canvas {
  display: block;
}

.stage-fallback--code {
  background:
    linear-gradient(rgba(92, 157, 255, 0.07) 1px, transparent 1px) 0 0 / 100% 48px,
    linear-gradient(90deg, rgba(92, 157, 255, 0.07) 1px, transparent 1px) 0 0 / 48px 100%,
    radial-gradient(circle at 18% 28%, #0a1c4a, #020308 70%);
}

.stage-fallback--music {
  background:
    radial-gradient(circle at 78% 35%, #4d1918, transparent 55%),
    radial-gradient(circle at 90% 85%, #2b0e0e, transparent 45%), #080202;
}
</style>
