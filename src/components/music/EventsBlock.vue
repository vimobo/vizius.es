<script setup>
// Próximos eventos. Las fechas pasadas desaparecen solas.
import images from '../../data/event-images.json'
import events from '../../data/events.json'
import { t } from '../../i18n/index.js'
import { dayOf, upcoming } from '../../lib/events.js'
import { vReveal } from '../../scroll/reveal.js'
import EventCard from './EventCard.vue'

const emit = defineEmits(['image', 'go'])

// Los eventos de ejemplo solo se ven en desarrollo: nunca en la web publicada.
const list = upcoming(events, dayOf(), { examples: import.meta.env.DEV })
const hasExamples = list.some((event) => event.example)
</script>

<template>
  <section id="events" class="events">
    <h2 v-reveal="'rise'">{{ t('music.events.title') }}</h2>
    <p v-if="hasExamples" v-reveal="'rise'" class="notice">{{ t('music.events.exampleNote') }}</p>

    <ul v-if="list.length">
      <EventCard
        v-for="event in list"
        :key="event.slug"
        :event="event"
        :image="images[event.slug]"
        @image="emit('image', $event)"
      />
    </ul>
    <div v-else v-reveal="'rise'" class="empty">
      <p>{{ t('music.events.empty') }}</p>
      <button type="button" @click="emit('go', 'bookings')">{{ t('music.nav.bookings') }}</button>
    </div>
  </section>
</template>

<style scoped>
.events {
  padding-block: 40px;
}

h2 {
  margin: 0 0 18px;
  font-size: clamp(1.5rem, 4vw, 2.3rem);
  text-shadow:
    0 0 14px #030308,
    0 0 4px #030308;
}

.notice {
  display: inline-block;
  margin: 0 0 18px;
  padding: 8px 14px;
  font-size: 0.76rem;
  line-height: 1.5;
  background: rgba(10, 2, 4, 0.88);
  border-radius: 18px;
}

ul {
  display: grid;
  gap: 18px;
  margin: 0;
  padding: 0;
}

.empty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  background: rgba(10, 2, 4, 0.9);
  border: 1px solid rgba(240, 78, 76, 0.3);
  border-radius: 22px;
}

.empty p {
  margin: 0;
  font-size: 0.86rem;
}

button {
  min-height: 44px;
  padding: 0 22px;
  font: 700 0.78rem var(--font-music);
  color: var(--on-music);
  background: var(--music);
  border: 0;
  border-radius: 99px;
  cursor: pointer;
}

button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
</style>
