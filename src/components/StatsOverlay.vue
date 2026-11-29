<script setup>
// Panel de rendimiento: añade ?stats a la dirección.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { stats } from '../engine/stage.js'

const text = ref('midiendo…')
let timer

onMounted(() => {
  timer = setInterval(() => {
    const fps = stats.fps ? stats.fps.toFixed(0) : '…'
    text.value = `${fps} fps · ${stats.particles.toLocaleString('es-ES')} partículas · dpr ${stats.pixelRatio.toFixed(2)} · nivel ${stats.level}`
  }, 500)
})

onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <output class="stats">{{ text }}</output>
</template>

<style scoped>
.stats {
  position: fixed;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  z-index: 40;
  padding: 6px 10px;
  font: 12px/1.3 var(--font-code);
  background: rgba(0, 0, 0, 0.75);
  pointer-events: none;
}
</style>
