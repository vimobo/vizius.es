<script setup>
import { computed, reactive } from 'vue'
import { projects } from '../../data/catalog.js'
import images from '../../data/project-images.json'
import { t } from '../../i18n/index.js'
import { facet, filterProjects, TECH_FILTERS, TYPE_FILTERS } from '../../lib/projects.js'
import { vReveal } from '../../scroll/reveal.js'
import ProjectCard from './ProjectCard.vue'

const emit = defineEmits(['image', 'try'])

const filters = reactive({ tech: null, type: null })
const visible = computed(() => filterProjects(projects, filters))

const groups = computed(() =>
  [
    { key: 'tech', values: TECH_FILTERS, label: (value) => value },
    { key: 'type', values: TYPE_FILTERS, label: (value) => t(`code.projects.types.${value}`) },
  ].map((group) => ({
    ...group,
    options: facet(projects, filters, group.key, group.values),
    all: filterProjects(projects, { ...filters, [group.key]: null }).length,
  })),
)

function clear() {
  filters.tech = null
  filters.type = null
}
</script>

<template>
  <section id="projects" class="projects">
    <h2 v-reveal="'line'">{{ t('code.projects.title') }}</h2>

    <div v-reveal="'rise'" class="filters">
      <div v-for="group in groups" :key="group.key" class="group" role="group" :aria-label="t(`code.projects.${group.key}`)">
        <span class="label" aria-hidden="true">{{ t(`code.projects.${group.key}`) }}</span>
        <div class="chips">
          <button
            type="button"
            :aria-pressed="filters[group.key] === null"
            @click="filters[group.key] = null"
          >
            {{ t('code.projects.all') }} <small>{{ group.all }}</small>
          </button>
          <button
            v-for="option in group.options"
            :key="option.value"
            type="button"
            :aria-pressed="filters[group.key] === option.value"
            :disabled="!option.count"
            @click="filters[group.key] = option.value"
          >
            {{ group.label(option.value) }} <small>{{ option.count }}</small>
          </button>
        </div>
      </div>
    </div>

    <p class="count" aria-live="polite">{{ t('code.projects.count', { n: visible.length }) }}</p>

    <ul v-if="visible.length" class="list">
      <ProjectCard
        v-for="project in visible"
        :key="project.slug"
        :project="project"
        :image="images[project.slug]"
        @image="emit('image', $event)"
        @try="emit('try', $event)"
      />
    </ul>
    <p v-else class="empty">
      {{ t('code.projects.empty') }}
      <button type="button" @click="clear">{{ t('code.projects.clear') }}</button>
    </p>
  </section>
</template>

<style scoped>
.projects {
  padding-block: 56px;
}

h2 {
  margin: 0 0 18px;
  font-size: clamp(1.6rem, 4vw, 2.5rem);
  color: #eef4ff;
}

.filters {
  display: grid;
  gap: 12px;
  padding: 16px;
  background: rgba(3, 6, 14, 0.9);
  border: 1px solid rgba(92, 157, 255, 0.35);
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
  padding: 0 14px;
  font: 500 0.78rem var(--font-code);
  color: var(--text);
  background: transparent;
  border: 1px solid rgba(92, 157, 255, 0.45);
  cursor: pointer;
}

button[aria-pressed='true'] small {
  opacity: 1 !important;
}

button small {
  margin-left: 4px;
  opacity: 0.7;
}

button[aria-pressed='true'] {
  font-weight: 700;
  color: #fff;
  background: var(--code);
  border-color: var(--code-bright);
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
  padding: 6px 10px;
  font-size: 0.75rem;
  background: rgba(3, 6, 14, 0.9);
}

h2 {
  text-shadow:
    0 0 14px #03040a,
    0 0 4px #03040a;
}

.list {
  display: grid;
  gap: 22px;
  margin: 0;
  padding: 0;
}

.empty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

/* En móvil cada fila de filtros se desliza en horizontal. */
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
