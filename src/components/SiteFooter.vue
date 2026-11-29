<script setup>
// Pie al final de Programación y de Música: redes y cómo se tratan los datos. El correo solo
// sale si `contact.json` tiene uno: ahora no se publica ninguno.
import contact from '../data/contact.json'
import seo from '../data/seo.json'
import { t } from '../i18n/index.js'
import { PROFILE_NAMES } from '../lib/seo.js'

defineProps({ world: { type: String, required: true } }) // 'code' o 'music'

const HANDLES = { instagram: '@vizius_x' }
// Un solo texto: dentro de un enlace flexible los espacios entre elementos se pierden.
const label = (name) => [PROFILE_NAMES[name], HANDLES[name], '↗'].filter(Boolean).join(' ')
const profiles = ['instagram', 'spotify', 'youtube', 'github'].filter((name) => seo.profiles[name])
const year = new Date().getFullYear()
const PRIVACY = ['who', 'use', 'keep', 'server', 'cookies']
</script>

<template>
  <!-- Sin animación ligada al scroll: al ser lo último, debe verse entero siempre. -->
  <footer :class="`site-footer site-footer--${world}`">
    <ul class="links" :aria-label="t('footer.label')">
      <li v-if="contact.email">
        <a :href="`mailto:${contact.email}`" :aria-label="`${t('footer.email')}: ${contact.email}`">
          {{ contact.email }}
        </a>
      </li>
      <li v-for="name in profiles" :key="name">
        <a :href="seo.profiles[name]" target="_blank" rel="noopener me">
          {{ label(name) }}
        </a>
      </li>
    </ul>

    <details class="privacy">
      <summary>{{ t('footer.privacy.title') }}</summary>
      <p v-for="key in PRIVACY" :key="key">{{ t(`footer.privacy.${key}`) }}</p>
    </details>

    <p class="rights">© {{ year }} VIZIUS_X</p>
  </footer>
</template>

<style scoped>
.site-footer {
  --line: rgba(92, 157, 255, 0.35);
  --accent: var(--code-bright);
  --corner: 0;
  margin-bottom: 20px;
  padding: 18px;
  text-align: center;
  background: rgba(3, 6, 14, 0.92);
  border: 1px solid var(--line);
  border-radius: var(--corner);
}

.site-footer--music {
  --line: rgba(240, 78, 76, 0.35);
  --accent: var(--music-bright);
  --corner: 24px;
  background: rgba(14, 3, 6, 0.92);
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin: 0;
  padding: 0;
  list-style: none;
}

.links a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--text);
  text-decoration: none;
  overflow-wrap: anywhere;
  border: 1px solid var(--line);
  border-radius: var(--corner);
}

.links a:hover,
.links a:focus-visible,
summary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.privacy {
  margin-top: 8px;
}

summary {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  font-size: 0.74rem;
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
}

.privacy p {
  max-width: 62ch;
  margin: 0 auto 10px;
  font-size: 0.74rem;
  line-height: 1.65;
  text-align: left;
}

.rights {
  margin: 6px 0 0;
  font-size: 0.68rem;
  opacity: 0.7;
}
</style>
