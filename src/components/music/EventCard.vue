<script setup>
// Un evento: fecha, lugar, quién lo organiza y sus enlaces.
import { computed, ref } from 'vue'
import { formatDate, t, tr } from '../../i18n/index.js'
import { linkFor } from '../../lib/events.js'
import { vReveal } from '../../scroll/reveal.js'
import { useCenterWatch } from '../../scroll/useCenterWatch.js'

const props = defineProps({
  event: { type: Object, required: true },
  image: { type: Object, default: null },
})
const emit = defineEmits(['image'])

const root = ref(null)
// Con cartel, el fondo lo reconstruye con partículas; sin él se queda el que había.
const show = () => props.image && emit('image', props.image)
useCenterWatch(root, show)

const longDate = computed(() =>
  formatDate(props.event.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
)

const links = computed(() => {
  const { event } = props
  const { name } = event.host
  return [
    { key: 'post', link: linkFor(event.post), label: t('music.events.postOf', { name }) },
    { key: 'contact', link: linkFor(event.host.contact), label: t('music.events.contactHost', { name }) },
    { key: 'tickets', link: linkFor(event.tickets), label: t('music.events.ticketsFor', { title: event.title }) },
  ].filter((item) => item.link)
})
</script>

<template>
  <li ref="root" class="item">
    <article v-reveal="'rise'" class="event" data-hover="card" @pointerenter="show" @focusin="show">
      <div class="day" aria-hidden="true">
        <b>{{ formatDate(event.date, { day: 'numeric' }) }}</b>
        <span>{{ formatDate(event.date, { month: 'short' }) }}</span>
      </div>

      <div class="text">
        <p v-if="event.example" class="example">{{ t('music.events.example') }}</p>
        <h3>{{ event.title }}</h3>
        <p class="when">
          <time :datetime="event.date">{{ longDate }}</time>
          <template v-if="event.time"> · {{ event.time }}</template>
        </p>
        <p class="where">{{ [event.venue, event.city].filter(Boolean).join(' · ') }}</p>
        <p v-if="event.note" class="note">{{ tr(event.note) }}</p>
        <p class="host">{{ t('music.events.host') }}: <b>{{ event.host.name }}</b></p>
      </div>

      <img
        v-if="image"
        class="poster"
        :src="image.thumb"
        :alt="t('music.events.poster', { title: event.title })"
        :width="96"
        :height="Math.round(96 / image.aspect)"
        loading="lazy"
      />

      <div v-if="links.length" class="actions">
        <a
          v-for="item in links"
          :key="item.key"
          :class="item.key"
          :href="item.link.href"
          :target="item.link.external ? '_blank' : undefined"
          :rel="item.link.external ? 'noopener' : undefined"
          :aria-label="item.label"
        >
          {{ t(`music.events.${item.key}`) }}<template v-if="item.link.external"> ↗</template>
        </a>
      </div>
    </article>
  </li>
</template>

<style scoped>
.item {
  list-style: none;
}

.event {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) auto;
  gap: 14px 16px;
  padding: 16px;
  background: rgba(10, 2, 4, 0.9);
  border: 1px solid rgba(240, 78, 76, 0.3);
  border-radius: 22px;
  transition: border-color 0.3s;
}

.event:hover,
.event:focus-within {
  border-color: var(--music-bright);
}

.day {
  display: grid;
  align-content: center;
  justify-items: center;
  align-self: start;
  width: 76px;
  height: 76px;
  color: var(--on-music);
  background: var(--music);
  border-radius: 50%;
}

.day b {
  font-size: 1.6rem;
  line-height: 1;
}

.day span {
  margin-top: 3px;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.text {
  min-width: 0;
}

p {
  margin: 0 0 4px;
  font-size: 0.8rem;
  line-height: 1.5;
}

h3 {
  margin: 0 0 6px;
  font-size: 1.1rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.example {
  display: inline-block;
  margin-bottom: 8px;
  padding: 2px 10px;
  font-size: 0.64rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--music-soft);
  border: 1px dashed currentColor;
  border-radius: 99px;
}

.when::first-letter {
  text-transform: uppercase;
}

.when,
.note {
  opacity: 0.82;
}

.where {
  color: var(--music-soft);
}

.host {
  margin: 8px 0 0;
  overflow-wrap: anywhere;
}

.poster {
  grid-column: 3;
  width: 96px;
  height: auto;
  align-self: start;
  border-radius: 12px;
}

.actions {
  display: flex;
  grid-column: 1 / -1;
  flex-wrap: wrap;
  gap: 8px;
}

.actions a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 18px;
  font: 700 0.76rem var(--font-music);
  color: var(--text);
  text-decoration: none;
  border: 1px solid rgba(240, 78, 76, 0.6);
  border-radius: 99px;
}

.actions .post {
  color: var(--on-music);
  background: var(--music);
  border-color: var(--music);
}

.actions a:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

@media (max-width: 520px) {
  .event {
    grid-template-columns: 60px minmax(0, 1fr);
  }

  .day {
    width: 60px;
    height: 60px;
  }

  .day b {
    font-size: 1.25rem;
  }

  /* El cartel pasa debajo del texto, para no estrecharlo. */
  .poster {
    grid-column: 2;
  }
}
</style>
