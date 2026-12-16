<script setup>
import { computed, ref } from 'vue'
import music from '../../data/music.json'
import { formatDate, t } from '../../i18n/index.js'
import { clock, downloadName } from '../../lib/music.js'
import { download } from '../../music/download.js'
import { play, player } from '../../music/player.js'
import { vReveal } from '../../scroll/reveal.js'
import { useCenterWatch } from '../../scroll/useCenterWatch.js'

const props = defineProps({ release: { type: Object, required: true } })
const emit = defineEmits(['image'])

const root = ref(null)
const open = ref(false)
// Un vídeo se presenta con su miniatura; el resto, con su portada.
const cover = computed(() =>
  props.release.video ? music.thumbs[props.release.video] : music.covers[props.release.slug],
)
const isAlbum = computed(() => props.release.type === 'album')
const show = () => emit('image', cover.value)
useCenterWatch(root, show)

const hasPreview = (track) => Boolean(music.previews[track.slug])
const fileOf = (track) => music.previews[track.slug]?.download
const save = (track) => download({ title: track.title, download: fileOf(track) })
const isPlaying = (track) => player.slug === track.slug && player.playing
const spotify = computed(() => `https://open.spotify.com/album/${props.release.spotify}`)
const spotifyTrack = (id) => `https://open.spotify.com/track/${id}`
const youtube = (id) => `https://www.youtube.com/watch?v=${id}`

// Un álbum enlaza a su lista; si no la tiene, YouTube encadena sus vídeos.
const youtubeRelease = computed(() => {
  const { youtubeList, tracks } = props.release
  if (!isAlbum.value) return youtube(tracks[0].youtube)
  if (youtubeList) return `https://www.youtube.com/playlist?list=${youtubeList}`
  return `https://www.youtube.com/watch_videos?video_ids=${tracks.map((t) => t.youtube).join(',')}`
})

function toggle(track) {
  show()
  play(track.slug)
}
</script>

<template>
  <li ref="root" class="item">
    <article
      v-reveal="'rise'"
      class="release"
      data-hover="card"
      :class="{ 'is-playing': release.tracks.some(isPlaying) }"
      @pointerenter="show"
      @focusin="show"
    >
      <div class="top">
        <img
          v-if="cover"
          :src="cover.thumb"
          :alt="t('music.discography.cover', { title: release.title })"
          width="132"
          height="132"
          loading="lazy"
        />
        <div class="meta">
          <p class="kind">{{ t(`music.discography.types.${release.type}`) }}</p>
          <h3>{{ release.title }}</h3>
          <p class="date">
            <time :datetime="release.date">{{ formatDate(release.date) }}</time>
            <template v-if="isAlbum">
              · {{ t('music.discography.tracks', { n: release.tracks.length }) }}
            </template>
          </p>
          <div class="actions">
            <button
              v-if="!isAlbum && hasPreview(release.tracks[0])"
              type="button"
              class="play"
              :data-sound="isPlaying(release.tracks[0]) ? 'pause' : 'play'"
              :aria-pressed="isPlaying(release.tracks[0])"
              :aria-label="
                t(isPlaying(release.tracks[0]) ? 'music.discography.pause' : 'music.discography.play', {
                  title: release.title,
                })
              "
              @click="toggle(release.tracks[0])"
            >
              {{ isPlaying(release.tracks[0]) ? '❚❚' : '▶' }}
              {{ t(isPlaying(release.tracks[0]) ? 'player.pause' : 'player.play') }}
            </button>
            <span v-else-if="!isAlbum" class="pending">{{ t('music.discography.pending') }}</span>
            <button
              v-if="isAlbum"
              type="button"
              class="play"
              :aria-expanded="open"
              @click="open = !open"
            >
              {{ t(open ? 'music.discography.hideTracks' : 'music.discography.showTracks') }}
            </button>
            <a :href="spotify" target="_blank" rel="noopener">Spotify ↗</a>
            <a :href="youtubeRelease" target="_blank" rel="noopener">YouTube ↗</a>
            <a
              v-if="!isAlbum && fileOf(release.tracks[0])"
              :href="fileOf(release.tracks[0])"
              :download="downloadName(release.tracks[0].title)"
              data-sound="release"
              @click.prevent="save(release.tracks[0])"
              :aria-label="t('music.discography.downloadTitle', { title: release.title })"
            >{{ t('music.discography.download') }} ↓</a>
          </div>
        </div>
      </div>

      <ol v-if="isAlbum && open" class="tracks">
        <li v-for="(track, i) in release.tracks" :key="track.slug">
          <button
            v-if="hasPreview(track)"
            type="button"
            class="round"
            :data-sound="isPlaying(track) ? 'pause' : 'play'"
            :aria-pressed="isPlaying(track)"
            :aria-label="
              t(isPlaying(track) ? 'music.discography.pause' : 'music.discography.play', {
                title: track.title,
              })
            "
            @click="toggle(track)"
          >
            {{ isPlaying(track) ? '❚❚' : '▶' }}
          </button>
          <span v-else class="round number" :title="t('music.discography.pending')">{{ i + 1 }}</span>
          <span class="name">
            {{ track.title }}
            <small>
              {{ formatDate(track.date ?? release.date) }}
              <template v-if="!hasPreview(track)"> · {{ t('music.discography.pending') }}</template>
            </small>
          </span>
          <span class="length">{{ clock(track.duration) }}</span>
          <span class="links">
            <a
              :href="spotifyTrack(track.spotify)"
              target="_blank"
              rel="noopener"
              :aria-label="`Spotify: ${track.title}`"
            >Spotify</a>
            <a
              :href="youtube(track.youtube)"
              target="_blank"
              rel="noopener"
              :aria-label="`YouTube: ${track.title}`"
            >YouTube</a>
            <a
              v-if="fileOf(track)"
              :href="fileOf(track)"
              :download="downloadName(track.title)"
              @click.prevent="save(track)"
              :aria-label="t('music.discography.downloadTitle', { title: track.title })"
            >{{ t('music.discography.download') }} ↓</a>
          </span>
        </li>
      </ol>
    </article>
  </li>
</template>

<style scoped>
.item {
  list-style: none;
}

.release {
  padding: 14px;
  background: rgba(10, 2, 4, 0.88);
  border: 1px solid rgba(240, 78, 76, 0.3);
  border-radius: 22px;
  transition: border-color 0.3s;
}

.release:hover,
.release:focus-within,
.release.is-playing {
  border-color: var(--music-bright);
}

.top {
  display: flex;
  gap: 16px;
}

img {
  flex: none;
  width: 132px;
  height: 132px;
  object-fit: cover;
  border-radius: 14px;
}

.meta {
  min-width: 0;
}

p {
  margin: 0;
}

.kind {
  font-size: 0.68rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--music-soft);
}

h3 {
  margin: 4px 0 6px;
  font-size: 1.15rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.date {
  margin-bottom: 12px;
  font-size: 0.8rem;
  opacity: 0.82;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.play,
.actions a {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  font: 700 0.76rem var(--font-music);
  color: var(--text);
  text-decoration: none;
  background: transparent;
  border: 1px solid rgba(240, 78, 76, 0.6);
  border-radius: 99px;
  cursor: pointer;
}

.actions .play {
  color: var(--on-music);
  background: var(--music);
  border-color: var(--music);
}

.pending {
  font-size: 0.74rem;
  opacity: 0.65;
}

.tracks {
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.tracks li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.round {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  font-size: 0.74rem;
  color: var(--text);
  background: rgba(240, 78, 76, 0.18);
  border: 1px solid rgba(240, 78, 76, 0.55);
  border-radius: 50%;
}

button.round {
  cursor: pointer;
}

button.round[aria-pressed='true'] {
  color: var(--on-music);
  background: var(--music);
}

.number {
  opacity: 0.45;
}

.name {
  flex: 1;
  min-width: 0;
  font-size: 0.84rem;
}

.name small {
  display: block;
  font-size: 0.68rem;
  opacity: 0.65;
}

.length {
  font-size: 0.74rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.75;
}

.links {
  display: flex;
  gap: 4px;
}

.links a {
  display: grid;
  place-items: center;
  min-height: 44px;
  padding: 0 6px;
  font-size: 0.7rem;
  color: var(--music-soft);
  text-decoration: none;
}

.links a:hover,
.links a:focus-visible {
  text-decoration: underline;
}

button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

@media (max-width: 520px) {
  /* En móvil los enlaces de cada canción pasan debajo de su nombre. */
  .tracks li {
    flex-wrap: wrap;
    row-gap: 0;
  }

  .links {
    width: 100%;
    padding-left: 50px;
  }

  .top {
    display: grid;
    grid-template-columns: 88px minmax(0, 1fr);
    grid-template-rows: auto auto 1fr;
    column-gap: 12px;
  }

  img {
    grid-row: 1 / span 3;
    width: 88px;
    height: 88px;
  }

  .meta {
    display: contents;
  }

  .actions {
    grid-column: 1 / -1;
    margin-top: 12px;
  }

  h3 {
    font-size: 0.98rem;
  }

  .date {
    margin-bottom: 0;
  }
}
</style>
