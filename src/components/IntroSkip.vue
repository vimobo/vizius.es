<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { intro } from '../engine/stage.js'
import { t } from '../i18n/index.js'

const skip = () => intro.skip()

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
  <button type="button" class="skip" @click="skip">{{ t('intro.skip') }}</button>
</template>

<style scoped>
.skip {
  position: fixed;
  right: 16px;
  bottom: max(16px, env(safe-area-inset-bottom));
  z-index: 40;
  min-height: 44px;
  padding: 0 18px;
  font: 500 0.72rem/1 var(--font-code);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text);
  background: rgba(3, 4, 10, 0.55);
  border: 1px solid rgba(232, 241, 255, 0.35);
  cursor: pointer;
  animation: appear 0.6s 0.5s both;
}

.skip:hover,
.skip:focus-visible {
  border-color: #fff;
  outline: none;
}

@keyframes appear {
  from {
    opacity: 0;
  }
}
</style>
