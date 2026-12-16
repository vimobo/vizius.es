<script setup>
import { computed, ref } from 'vue'
import { t, tr } from '../../i18n/index.js'
import { resolveMode } from '../../lib/demo.js'
import { vReveal } from '../../scroll/reveal.js'
import { useCenterWatch } from '../../scroll/useCenterWatch.js'

const props = defineProps({
  project: { type: Object, required: true },
  image: { type: Object, default: null },
})
const emit = defineEmits(['image', 'try'])

// Lo que ocupa la portada, para elegir su versión: casi todo el ancho en vertical y la columna
// de CodeView en el resto. En píxeles porque aquí `rem` no sigue la letra de las pantallas
// grandes (main.css).
const SIZES = [
  '(max-width: 900px) and (orientation: portrait) calc(100vw - 50px)',
  '(min-width: 2400px) 840px',
  '(min-width: 1800px) 720px',
  'min(640px, 52vw)',
].join(', ')

const root = ref(null)
const title = computed(() => tr(props.project.title))
const show = () => emit('image', props.image)
const mode = computed(() => resolveMode(props.project, window.location.protocol))

useCenterWatch(root, show)
</script>

<template>
  <li ref="root" class="item">
    <article v-reveal="'block'" class="project" data-hover="card" @pointerenter="show" @focusin="show">
      <figure v-if="image">
        <img
          :src="image.thumb"
          :srcset="image.srcset"
          :sizes="SIZES"
          :alt="t('code.projects.shot', { title })"
          width="1280"
          height="800"
          loading="lazy"
          decoding="async"
        />
      </figure>

      <div class="text">
        <p class="kind">{{ t(`code.projects.types.${project.type}`) }}</p>
        <h3>
          <a v-if="project.repo" :href="project.repo" target="_blank" rel="noopener">
            {{ title }}<span class="sr-only"> · {{ t('code.projects.onGithub') }}</span>
          </a>
          <template v-else>{{ title }}</template>
        </h3>
        <p>{{ tr(project.description) }}</p>
        <ul class="stack">
          <li v-for="tech in project.stack" :key="tech">{{ tech }}</li>
        </ul>
        <div class="actions">
          <a
            v-if="project.repo"
            class="button"
            :href="project.repo"
            target="_blank"
            rel="noopener"
          >
            {{ t('code.projects.repo') }} ↗
          </a>
          <a
            v-if="mode === 'external'"
            class="button button--main"
            :href="project.demoUrl"
            target="_blank"
            rel="noopener"
          >
            {{ t('code.projects.try') }} ↗
          </a>
          <button
            v-else-if="mode"
            type="button"
            class="button button--main"
            data-sound="none"
            @click="emit('try', project.slug)"
          >
            ▶ {{ t('code.projects.try') }}
          </button>
          <button v-else type="button" class="button" disabled>
            {{ t('code.projects.soon') }}
          </button>
        </div>
      </div>
    </article>
  </li>
</template>

<style scoped>
.item {
  list-style: none;
}

.project {
  overflow: hidden;
  background: rgba(3, 6, 14, 0.9);
  border: 1px solid rgba(92, 157, 255, 0.35);
}

.project:hover,
.project:focus-within {
  border-color: var(--code-bright);
}

figure {
  position: relative;
  margin: 0;
}

figure img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 7;
  object-fit: cover;
}

.text {
  padding: 16px 20px 20px;
}

p {
  margin: 0 0 12px;
  font-size: 0.86rem;
  line-height: 1.65;
}

.kind {
  margin-bottom: 4px;
  font-size: 0.68rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--code-alt);
}

h3 {
  margin: 0 0 8px;
  font-size: 1.35rem;
  color: #eef4ff;
}

h3 a {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: rgba(92, 157, 255, 0.55);
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
}

h3 a:hover,
h3 a:focus-visible {
  color: var(--code-bright);
  text-decoration-color: currentColor;
}

h3 a:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}

.stack {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
}

.stack li {
  padding: 4px 8px;
  font-size: 0.7rem;
  border: 1px solid rgba(92, 157, 255, 0.45);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.button {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  font: 700 0.78rem var(--font-code);
  color: var(--text);
  text-decoration: none;
  background: transparent;
  border: 1px solid var(--code-bright);
  cursor: pointer;
}

.button--main {
  color: #fff;
  background: var(--code);
}

.button:disabled {
  opacity: 0.5;
  border-style: dashed;
  cursor: default;
}
</style>
