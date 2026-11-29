<script setup>
// Lanzamientos con filtros por año y tipo; la elección queda en la dirección.
import { computed, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import releases from '../../data/releases.json'
import { t } from '../../i18n/index.js'
import {
  filterReleases,
  newestFirst,
  RELEASE_TYPES,
  releaseFacet,
  yearsOf,
} from '../../lib/music.js'
import { ScrollTrigger, vReveal } from '../../scroll/reveal.js'
import ReleaseCard from './ReleaseCard.vue'

const emit = defineEmits(['image'])
const route = useRoute()
const router = useRouter()

const sorted = newestFirst(releases)
const years = yearsOf(releases)

const filters = computed(() => ({
  year: years.includes(route.query.year) ? route.query.year : null,
  type: RELEASE_TYPES.includes(route.query.type) ? route.query.type : null,
}))
const visible = computed(() => filterReleases(sorted, filters.value))

// Los tramos de scroll se recalculan cuando las tarjetas ya han llegado a su sitio.
const MOVE = 650 // ms, algo más que la animación de recolocación
let settle = 0
watch(
  () => visible.value.map((release) => release.slug).join(),
  () => {
    clearTimeout(settle)
    settle = setTimeout(() => ScrollTrigger.refresh(), MOVE)
  },
)
onBeforeUnmount(() => clearTimeout(settle))

function set(key, value) {
  const query = { ...route.query, [key]: value }
  if (!value) delete query[key]
  router.replace({ query, hash: route.hash })
}

function clear() {
  const query = { ...route.query }
  delete query.year
  delete query.type
  router.replace({ query, hash: route.hash })
}

const groups = computed(() =>
  [
    { key: 'year', values: years, label: (value) => value },
    {
      key: 'type',
      values: RELEASE_TYPES,
      label: (value) => t(`music.discography.typesPlural.${value}`),
    },
  ].map((group) => ({
    ...group,
    options: releaseFacet(releases, filters.value, group.key, group.values),
    all: filterReleases(releases, { ...filters.value, [group.key]: null }).length,
  })),
)
</script>

<template>
  <section id="discography" class="discography">
    <h2 v-reveal="'rise'">{{ t('music.discography.title') }}</h2>

    <div v-reveal="'rise'" class="filters">
      <div
        v-for="group in groups"
        :key="group.key"
        class="group"
        role="group"
        :aria-label="t(`music.discography.${group.key}`)"
      >
        <span class="label" aria-hidden="true">{{ t(`music.discography.${group.key}`) }}</span>
        <div class="chips">
          <button type="button" :aria-pressed="!filters[group.key]" @click="set(group.key, null)">
            {{ t('music.discography.all') }} <small>{{ group.all }}</small>
          </button>
          <button
            v-for="option in group.options"
            :key="option.value"
            type="button"
            :aria-pressed="filters[group.key] === option.value"
            :disabled="!option.count"
            @click="set(group.key, option.value)"
          >
            {{ group.label(option.value) }} <small>{{ option.count }}</small>
          </button>
        </div>
      </div>
    </div>

    <p class="count" aria-live="polite">
      {{ t('music.discography.count', { n: visible.length }) }}
    </p>

    <TransitionGroup v-if="visible.length" tag="ul" name="flow" class="list">
      <ReleaseCard
        v-for="release in visible"
        :key="release.slug"
        :release="release"
        @image="emit('image', $event)"
      />
    </TransitionGroup>
    <p v-else class="empty">
      {{ t('music.discography.empty') }}
      <button type="button" @click="clear">{{ t('music.discography.clear') }}</button>
    </p>
  </section>
</template>

<style scoped>
.discography {
  padding-block: 24px 56px;
}

h2 {
  margin: 0 0 18px;
  font-size: clamp(1.5rem, 4vw, 2.3rem);
  text-shadow:
    0 0 14px #030308,
    0 0 4px #030308;
}

.filters {
  display: grid;
  gap: 12px;
  padding: 16px;
  background: rgba(10, 2, 4, 0.88);
  border: 1px solid rgba(240, 78, 76, 0.3);
  border-radius: 22px;
}

.group {
  min-width: 0;
}

.label {
  display: block;
  margin-bottom: 6px;
  font-size: 0.68rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.8;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

button {
  min-height: 44px;
  padding: 0 16px;
  font: 600 0.76rem var(--font-music);
  color: var(--text);
  background: transparent;
  border: 1px solid rgba(240, 78, 76, 0.5);
  border-radius: 99px;
  cursor: pointer;
  transition: background-color 0.3s;
}

button small {
  margin-left: 4px;
  opacity: 0.7;
}

button[aria-pressed='true'] {
  color: var(--on-music);
  background: var(--music);
  border-color: var(--music);
}

button[aria-pressed='true'] small {
  opacity: 1;
}

button:disabled {
  opacity: 0.35;
  cursor: default;
}

button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.count {
  display: inline-block;
  margin: 14px 0;
  padding: 6px 12px;
  font-size: 0.74rem;
  background: rgba(10, 2, 4, 0.88);
  border-radius: 99px;
}

.list {
  position: relative;
  display: grid;
  gap: 18px;
  margin: 0;
  padding: 0;
}

/* Al filtrar, las tarjetas se recolocan con fluidez. */
.flow-move,
.flow-enter-active {
  transition:
    transform 0.55s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.55s;
}

.flow-enter-from {
  opacity: 0;
  transform: scale(0.94);
}

.flow-leave-active {
  display: none;
}

.empty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

@media (max-width: 640px) {
  .chips {
    flex-wrap: nowrap;
    padding-bottom: 4px;
    overflow-x: auto;
  }

  .chips button {
    flex: none;
  }
}
</style>
