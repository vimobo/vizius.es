<script setup>
// Sesiones y videoclips. YouTube solo se carga al pulsar una miniatura.
import { ref, watch } from 'vue'
import music from '../../data/music.json'
import releases from '../../data/releases.json'
import videos from '../../data/videos.json'
import { formatDate, t } from '../../i18n/index.js'
import { clock } from '../../lib/music.js'
import { pause, player } from '../../music/player.js'
import { vReveal } from '../../scroll/reveal.js'

const emit = defineEmits(['image'])

const active = ref(null)
const listed = new Set(releases.map((release) => release.video).filter(Boolean))
const groups = [
  { id: 'sessions', items: videos.filter((video) => video.kind === 'session') },
  // Los que ya salen en la discografía no se repiten.
  { id: 'clips', items: videos.filter((video) => video.kind === 'clip' && !listed.has(video.id)) },
]

function start(video) {
  pause() // nunca suenan a la vez
  active.value = video.id
}
watch(
  () => player.playing,
  (playing) => playing && (active.value = null),
)

const embed = (id) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`
const duration = (seconds) =>
  seconds >= 3600
    ? `${Math.floor(seconds / 3600)} h ${Math.floor((seconds % 3600) / 60)} min`
    : clock(seconds)
</script>

<template>
  <section v-for="group in groups" :id="group.id" :key="group.id" class="videos">
    <h2 v-reveal="'rise'">{{ t(`music.${group.id}.title`) }}</h2>
    <p v-reveal="'rise'" class="note">{{ t(`music.${group.id}.note`) }}</p>

    <ul :class="group.id">
      <li v-for="video in group.items" :key="video.id">
        <article
          v-reveal="'rise'"
          class="video"
          @pointerenter="emit('image', music.thumbs[video.id])"
        >
          <div class="screen">
            <iframe
              v-if="active === video.id"
              :src="embed(video.id)"
              :title="video.title"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerpolicy="strict-origin-when-cross-origin"
              allowfullscreen
            ></iframe>
            <button
              v-else
              type="button"
              :aria-label="t('music.video.play', { title: video.title })"
              @click="start(video)"
              @focus="emit('image', music.thumbs[video.id])"
            >
              <img
                v-if="music.thumbs[video.id]"
                :src="music.thumbs[video.id].thumb"
                alt=""
                width="480"
                height="270"
                loading="lazy"
              />
              <span aria-hidden="true">▶</span>
              <em>{{ duration(video.duration) }}</em>
            </button>
          </div>
          <h3>{{ video.title }}</h3>
          <p>
            <time :datetime="video.date">{{ formatDate(video.date) }}</time>
            <template v-if="video.styles"> · {{ video.styles }}</template>
          </p>
          <p v-if="video.credit" class="credit">{{ video.credit }}</p>
          <p v-if="video.channel" class="credit">
            {{ t('music.video.channel', { name: video.channel }) }}
          </p>
        </article>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.videos {
  padding-block: 40px;
}

h2 {
  margin: 0 0 8px;
  font-size: clamp(1.5rem, 4vw, 2.3rem);
  text-shadow:
    0 0 14px #030308,
    0 0 4px #030308;
}

.note {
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
  list-style: none;
}

.clips {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr));
}

.video {
  height: 100%;
  padding: 12px;
  background: rgba(10, 2, 4, 0.88);
  border: 1px solid rgba(240, 78, 76, 0.3);
  border-radius: 20px;
}

.video:hover,
.video:focus-within {
  border-color: var(--music-bright);
}

.screen {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 12px;
}

iframe,
.screen button,
.screen img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}

.screen button {
  padding: 0;
  background: #000;
  cursor: pointer;
}

.screen img {
  object-fit: cover;
  transition: transform 0.5s;
}

.screen button:hover img {
  transform: scale(1.05);
}

.screen span {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 62px;
  height: 62px;
  color: var(--on-music);
  background: var(--music);
  border-radius: 50%;
  transform: translate(-50%, -50%);
}

.screen em {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 3px 8px;
  font: normal 0.7rem var(--font-music);
  color: #fff;
  background: rgba(0, 0, 0, 0.82);
  border-radius: 8px;
}

.screen button:focus-visible {
  outline: 3px solid #fff;
  outline-offset: -3px;
}

h3 {
  margin: 10px 4px 4px;
  font-size: 0.9rem;
  line-height: 1.35;
}

.video p {
  margin: 0 4px 2px;
  font-size: 0.72rem;
  opacity: 0.78;
}

.video .credit {
  color: var(--music-soft);
}
</style>
