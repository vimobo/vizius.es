<script setup>
import { useRoute, useRouter } from 'vue-router'
import { LOCALES } from '../i18n/core.js'
import { locale, setLocale, t } from '../i18n/index.js'

defineProps({ ready: Boolean })

const route = useRoute()
const router = useRouter()

function choose(next) {
  setLocale(next)
  // Un ?lang= antiguo en la dirección volvería a imponerse al recargar.
  if (route.query.lang) {
    const query = { ...route.query }
    delete query.lang
    router.replace({ query, hash: route.hash })
  }
}
</script>

<template>
  <div class="lang" :class="{ 'is-waiting': !ready }" role="group" :aria-label="t('lang.label')">
    <button
      v-for="code in LOCALES"
      :key="code"
      type="button"
      :class="`option option--${code}`"
      :lang="code"
      :aria-pressed="locale === code"
      @click="choose(code)"
    >
      {{ code.toUpperCase() }}
    </button>
  </div>
</template>

<style scoped>
.lang {
  position: fixed;
  top: max(12px, env(safe-area-inset-top));
  right: calc(48px + env(safe-area-inset-right)); /* deja sitio a la barra anclada */
  z-index: 35;
  display: flex;
  background: rgba(3, 4, 10, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  transition:
    opacity 0.6s,
    visibility 0.6s;
}

.lang.is-waiting {
  visibility: hidden;
  opacity: 0;
}

@media (max-width: 900px), (max-height: 520px) {
  .lang {
    right: var(--dock);
  }
}

/* Neutro en los dos mundos: sin sus colores, para no competir con el contenido. */
.option {
  min-width: 44px;
  min-height: 44px;
  padding: 0 10px;
  font: 600 0.74rem/1 system-ui, 'Segoe UI', sans-serif;
  letter-spacing: 0.08em;
  color: rgba(238, 242, 248, 0.5);
  background: transparent;
  border: 0;
  cursor: pointer;
}

.option + .option {
  border-left: 1px solid rgba(255, 255, 255, 0.14);
}

.option:hover,
.option[aria-pressed='true'] {
  color: #fff;
}

.option[aria-pressed='true'] {
  text-decoration: underline;
  text-underline-offset: 6px;
}

.option:focus-visible {
  outline: 1px solid #fff;
  outline-offset: -3px;
}
</style>
