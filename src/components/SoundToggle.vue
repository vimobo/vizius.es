<script setup>
// Silenciar o activar el sonido de la interfaz. Se recuerda entre visitas.
import { computed } from 'vue'
import { t } from '../i18n/index.js'
import { sound, toggleMuted } from '../sound/index.js'

defineProps({ ready: Boolean })

const on = computed(() => !sound.muted)
</script>

<template>
  <button
    type="button"
    class="sound"
    :class="{ 'is-waiting': !ready }"
    :aria-label="t('sound.label')"
    :aria-pressed="on"
    :title="t(on ? 'sound.on' : 'sound.off')"
    data-sound="none"
    @click="toggleMuted"
  >
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path class="cone" d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      <g class="waves">
        <path d="M15.2 9.2a4 4 0 0 1 0 5.6" />
        <path d="M17.6 6.8a7.4 7.4 0 0 1 0 10.4" />
      </g>
      <path class="slash" d="M16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  </button>
</template>

<style scoped>
.sound {
  position: fixed;
  top: max(12px, env(safe-area-inset-top));
  /* A la izquierda del selector de idioma (dos botones de 44 px y su borde). */
  right: calc(48px + 99px + env(safe-area-inset-right));
  z-index: 35;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  padding: 0;
  color: rgba(238, 242, 248, 0.78);
  background: rgba(3, 4, 10, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  cursor: pointer;
  transition:
    color 0.2s,
    opacity 0.6s,
    visibility 0.6s;
}

.sound.is-waiting {
  visibility: hidden;
  opacity: 0;
}

@media (max-width: 900px), (max-height: 520px) {
  .sound {
    right: calc(var(--dock) + 99px);
  }
}

.sound:hover,
.sound[aria-pressed='true']:focus-visible {
  color: #fff;
}

.sound:focus-visible {
  outline: 1px solid #fff;
  outline-offset: -3px;
}

svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.cone {
  fill: currentColor;
  stroke-width: 1.2;
}

/* Sonido activado: ondas. Silenciado: una cruz y la bocina atenuada. */
.slash {
  display: none;
}

.sound[aria-pressed='false'] {
  color: rgba(238, 242, 248, 0.45);
}

.sound[aria-pressed='false'] .waves {
  display: none;
}

.sound[aria-pressed='false'] .slash {
  display: block;
}
</style>
