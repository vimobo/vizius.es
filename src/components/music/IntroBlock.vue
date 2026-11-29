<script setup>
// Presentación como músico: lo primero que se ve en la sección.
import { ref } from 'vue'
import artist from '../../data/artist.json'
import bookings from '../../data/bookings.json'
import music from '../../data/music.json'
import releases from '../../data/releases.json'
import videos from '../../data/videos.json'
import { t, tr } from '../../i18n/index.js'
import { enter } from '../../music/immersive.js'
import { vReveal } from '../../scroll/reveal.js'
import { useCenterWatch } from '../../scroll/useCenterWatch.js'

const emit = defineEmits(['image', 'go'])
const root = ref(null)

// De fondo, la portada con el logo.
useCenterWatch(root, () => emit('image', music.covers['vizius-x-i']))

const figures = [
  ['releases', releases.length],
  ['albums', releases.filter((release) => release.type === 'album').length],
  ['sets', videos.filter((video) => video.kind === 'session').length],
]
</script>

<template>
  <section id="intro" ref="root" class="intro">
    <article v-reveal="'rise'" class="card">
      <p class="name">{{ artist.name }}</p>
      <h2>{{ t('music.intro.title') }}</h2>
      <p v-for="(paragraph, i) in tr({ ...artist.bio })" :key="i">{{ paragraph }}</p>

      <dl class="figures">
        <div v-for="[key, value] in figures" :key="key">
          <dt>{{ t(`music.intro.${key}`) }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>

      <ul class="styles" :aria-label="t('music.booking.styles')">
        <li v-for="style in bookings.styles" :key="style">{{ style }}</li>
      </ul>

      <div class="actions">
        <button type="button" class="main" @click="emit('go', 'discography')">
          ▶ {{ t('music.intro.listen') }}
        </button>
        <button type="button" @click="emit('go', 'bookings')">{{ t('music.nav.bookings') }}</button>
        <button type="button" @click="enter">⛶ {{ t('player.immersive') }}</button>
      </div>
    </article>
  </section>
</template>

<style scoped>
.intro {
  padding-block: 8px 28px;
}

.card {
  padding: 24px;
  background: rgba(8, 2, 2, 0.92);
  border: 1px solid rgba(240, 78, 76, 0.45);
  border-radius: 24px;
}

.name {
  margin: 0;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.24em;
  color: var(--music-bright);
}

h2 {
  margin: 6px 0 16px;
  font-size: clamp(1.5rem, 4vw, 2.3rem);
  line-height: 1.2;
}

p {
  margin: 0 0 12px;
  font-size: 0.86rem;
  line-height: 1.7;
}

.figures {
  display: flex;
  gap: 28px;
  margin: 18px 0;
}

.figures div {
  display: flex;
  flex-direction: column-reverse;
}

dt {
  font-size: 0.72rem;
  opacity: 0.78;
}

dd {
  margin: 0;
  font-size: 2rem;
  font-weight: 700;
  line-height: 1.1;
  color: var(--music-bright);
}

ul {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 18px;
  padding: 0;
  list-style: none;
}

li {
  padding: 6px 14px;
  font-size: 0.74rem;
  border: 1px solid rgba(240, 78, 76, 0.55);
  border-radius: 99px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

button {
  min-height: 46px;
  padding: 0 22px;
  font: 700 0.8rem var(--font-music);
  color: var(--text);
  background: transparent;
  border: 1px solid var(--music-bright);
  border-radius: 99px;
  cursor: pointer;
}

.main {
  color: var(--on-music);
  background: var(--music);
}

button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
</style>
