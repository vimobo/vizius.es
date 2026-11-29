<script setup>
// Explica por qué una descarga no ha empezado.
import { t } from '../../i18n/index.js'
import { notice } from '../../music/download.js'
</script>

<template>
  <div class="notice" role="status" aria-live="polite">
    <p v-if="notice">{{ t(`player.downloadResult.${notice}`) }}</p>
  </div>
</template>

<style scoped>
.notice {
  position: fixed;
  top: calc(126px + env(safe-area-inset-top)); /* debajo de la navegación */
  right: 16px;
  left: 16px;
  z-index: 45;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

p {
  max-width: 44ch;
  margin: 0;
  padding: 12px 18px;
  font: 600 0.8rem/1.5 var(--font-music);
  text-align: center;
  background: rgba(10, 2, 4, 0.95);
  border: 1px solid var(--music-bright);
  border-radius: 18px;
}
</style>
