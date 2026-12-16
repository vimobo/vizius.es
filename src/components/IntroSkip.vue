<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { intro } from '../engine/stage.js'
import { t } from '../i18n/index.js'
import { sound, unlock } from '../sound/index.js'

const skip = () => intro.skip()

// El navegador no deja sonar hasta que hay un gesto. Este botón lo da sin saltar la entrada
// (cualquier otro clic la salta): el sonido se une por donde vaya la animación.
const offerSound = computed(() => !sound.muted && !sound.unlocked)

function onKey(event) {
  if (!['Escape', 'Enter', ' '].includes(event.key)) return
  event.preventDefault()
  skip()
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('pointerdown', skip)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('pointerdown', skip)
})
</script>

<template>
  <div class="actions">
    <button
      v-if="offerSound"
      type="button"
      class="button"
      data-sound="none"
      @pointerdown.stop
      @keydown.stop
      @click="unlock"
    >
      {{ t('sound.chip') }}
    </button>
    <button type="button" class="button" @click="skip">{{ t('intro.skip') }}</button>
  </div>
</template>

<style scoped>
.actions {
  position: fixed;
  right: 16px;
  bottom: max(16px, env(safe-area-inset-bottom));
  z-index: 40;
  display: flex;
  gap: 10px;
  animation: appear 0.6s 0.5s both;
}

.button {
  min-height: 44px;
  padding: 0 18px;
  font: 500 0.72rem/1 var(--font-code);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text);
  background: rgba(3, 4, 10, 0.55);
  border: 1px solid rgba(232, 241, 255, 0.35);
  cursor: pointer;
}

.button:hover,
.button:focus-visible {
  border-color: #fff;
  outline: none;
}

@keyframes appear {
  from {
    opacity: 0;
  }
}
</style>
