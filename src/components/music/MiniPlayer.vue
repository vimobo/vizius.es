<script setup>
// Barra de reproducción, visible en toda la web mientras haya una canción elegida.
import { computed, onBeforeUnmount, watch } from 'vue'
import music from '../../data/music.json'
import { formatDate, t } from '../../i18n/index.js'
import { clock, downloadName } from '../../lib/music.js'
import { download } from '../../music/download.js'
import { enter, exit, immersive } from '../../music/immersive.js'
import { close, current, player, seek, setVolume, step, toggle, tracks } from '../../music/player.js'

const index = computed(() => tracks.findIndex((track) => track.slug === player.slug))
const progress = computed(() => (player.duration ? player.time / player.duration : 0))
const cover = computed(() => {
  const track = current.value
  if (!track) return null
  return (track.video ? music.thumbs[track.youtube] : music.covers[track.release])?.thumb
})

// Las vistas dejan sitio a la barra con esta variable. En móviles con barra de inicio, la del
// reproductor sube y hay que reservar también ese margen.
const SPACE = 'calc(var(--player-size) + max(8px, env(safe-area-inset-bottom)) - 8px)'
const reserve = (visible) =>
  document.documentElement.style.setProperty('--player', visible ? SPACE : '0px')
watch(() => Boolean(current.value), reserve, { immediate: true })
onBeforeUnmount(() => reserve(false))

// Cerrar el reproductor también saca de la pantalla completa.
function shut() {
  exit()
  close()
}

function onSeek(event) {
  const box = event.currentTarget.getBoundingClientRect()
  seek((event.clientX - box.left) / box.width)
}

// Segundos que avanza cada tecla en la barra de progreso.
const KEY_STEPS = {
  ArrowLeft: -5,
  ArrowDown: -5,
  ArrowRight: 5,
  ArrowUp: 5,
  PageDown: -30,
  PageUp: 30,
  Home: -Infinity,
}

function onKey(event) {
  const delta = KEY_STEPS[event.key]
  if (delta === undefined || !player.duration) return
  event.preventDefault()
  seek((player.time + delta) / player.duration)
}
</script>

<template>
  <Transition name="player">
    <aside v-if="current" class="player" :aria-label="t('player.label')">
      <img v-if="cover" :src="cover" alt="" width="52" height="52" />
      <div class="info">
        <strong>{{ current.title }}</strong>
        <small>{{ player.failed ? t('player.failed') : formatDate(current.date) }}</small>
      </div>

      <div class="controls">
        <button type="button" class="prev" data-sound="prev" :disabled="index <= 0" :aria-label="t('player.prev')" @click="step(-1)">⏮</button>
        <button
          type="button"
          class="main"
          :data-sound="player.playing ? 'pause' : 'play'"
          :aria-label="t(player.playing ? 'player.pause' : 'player.play')"
          @click="toggle"
        >
          {{ player.playing ? '❚❚' : '▶' }}
        </button>
        <button
          type="button"
          class="next"
          data-sound="next"
          :disabled="index >= tracks.length - 1"
          :aria-label="t('player.next')"
          @click="step(1)"
        >⏭</button>
      </div>

      <div class="timeline">
        <span>{{ clock(player.time) }}</span>
        <div
          class="wave"
          role="slider"
          tabindex="0"
          :aria-label="t('player.seek')"
          aria-valuemin="0"
          :aria-valuemax="Math.round(player.duration)"
          :aria-valuenow="Math.round(player.time)"
          :aria-valuetext="clock(player.time)"
          @pointerdown="onSeek"
          @keydown="onKey"
        >
          <div class="bars">
            <i v-for="(peak, i) in current.peaks" :key="i" :style="{ height: `${12 + peak * 88}%` }"></i>
          </div>
          <div class="bars played" :style="{ clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)` }">
            <i v-for="(peak, i) in current.peaks" :key="i" :style="{ height: `${12 + peak * 88}%` }"></i>
          </div>
        </div>
        <span>{{ clock(player.duration) }}</span>
      </div>

      <input
        class="volume"
        type="range"
        min="0"
        max="1"
        step="0.05"
        :value="player.volume"
        :aria-label="t('player.volume')"
        @input="setVolume(Number($event.target.value))"
      />
      <a
        v-if="current.download"
        class="tool download"
        data-sound="release"
        :href="current.download"
        :download="downloadName(current.title)"
        @click.prevent="download(current)"
        :aria-label="t('player.download', { title: current.title })"
        :title="t('player.download', { title: current.title })"
      >↓</a>
      <button
        type="button"
        class="tool full"
        :data-sound="immersive.active ? 'close' : 'open'"
        :aria-label="t(immersive.active ? 'player.exitFullscreen' : 'player.immersive')"
        :title="t(immersive.active ? 'player.exitFullscreen' : 'player.immersive')"
        :aria-pressed="immersive.active"
        @click="immersive.active ? exit() : enter()"
      >⛶</button>
      <button type="button" class="close" data-sound="close" :aria-label="t('player.close')" @click="shut">✕</button>
    </aside>
  </Transition>
</template>

<style scoped>
.player {
  position: fixed;
  right: 52px;
  bottom: max(8px, env(safe-area-inset-bottom));
  left: 52px;
  z-index: 32;
  display: grid;
  grid-template-columns: 52px minmax(120px, 220px) auto minmax(0, 1fr) 100px auto auto 44px;
  align-items: center;
  gap: 14px;
  height: 72px;
  padding: 10px;
  font-family: var(--font-music);
  background: rgba(8, 2, 4, 0.94);
  border: 1px solid rgba(240, 78, 76, 0.55);
  border-radius: 18px;
}

img {
  border-radius: 10px;
}

.info {
  min-width: 0;
}

.info strong,
.info small {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.info strong {
  font-size: 0.86rem;
}

.info small {
  font-size: 0.7rem;
  color: var(--music-soft);
}

.controls {
  display: flex;
  gap: 4px;
}

button {
  min-width: 44px;
  min-height: 44px;
  color: var(--text);
  background: transparent;
  border: 0;
  border-radius: 99px;
  cursor: pointer;
}

button:disabled {
  opacity: 0.3;
  cursor: default;
}

.tool {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  font-size: 1.1rem;
  color: var(--text);
  text-decoration: none;
  border-radius: 99px;
}

.tool:hover {
  background: rgba(240, 78, 76, 0.22);
}

.controls .main {
  color: var(--on-music);
  background: var(--music);
}

button:focus-visible,
.tool:focus-visible,
.wave:focus-visible,
.volume:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.timeline {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
}

.wave {
  position: relative;
  flex: 1;
  height: 44px;
  cursor: pointer;
  touch-action: none;
  container-type: inline-size;
}

.bars {
  position: absolute;
  inset: 4px 0;
  display: flex;
  align-items: center;
  gap: 1px;
}

.bars i {
  flex: 1;
  background: rgba(255, 255, 255, 0.24);
  border-radius: 2px;
}

.played i {
  background: var(--music-bright);
}

/* En una barra estrecha los huecos se comerían las 120 barras: se dibujan juntas. */
@container (max-width: 360px) {
  .bars {
    gap: 0;
  }

  .bars i {
    border-radius: 0;
  }
}

.volume {
  width: 100%;
  height: 44px;
  accent-color: var(--music);
}

.player-enter-active,
.player-leave-active {
  transition:
    transform 0.45s cubic-bezier(0.2, 0.9, 0.25, 1.1),
    opacity 0.45s;
}

.player-enter-from,
.player-leave-to {
  opacity: 0;
  transform: translateY(110%);
}

/* Pantallas pequeñas: centrado y casi a todo el ancho, con el mismo margen a los dos lados. */
@media (max-width: 900px), (max-height: 520px) {
  .player {
    --side: max(8px, env(safe-area-inset-left), env(safe-area-inset-right));
    right: var(--side);
    left: var(--side);
  }
}

@media (max-width: 900px) {
  .player {
    grid-template-columns: 44px minmax(0, 1fr) 44px 44px 44px;
    grid-template-areas:
      'info info full main close'
      'prev time time time next';
    gap: 4px 6px;
    height: auto;
    padding: 4px 10px;
  }

  img,
  .volume,
  .download {
    display: none;
  }

  .controls {
    display: contents;
  }

  .info {
    grid-area: info;
  }

  .full {
    grid-area: full;
  }

  .main {
    grid-area: main;
  }

  .close {
    grid-area: close;
  }

  .prev {
    grid-area: prev;
  }

  .next {
    grid-area: next;
  }

  .timeline {
    grid-area: time;
    min-width: 0;
  }
}

/* Poco alto (móvil en horizontal): todo en una fila. */
@media (max-height: 520px) {
  .player {
    grid-template-columns: minmax(0, 0.5fr) 44px 44px 44px minmax(0, 1fr) 44px 44px;
    grid-template-areas: 'info prev main next time full close';
    gap: 6px;
    height: auto;
    padding: 4px 10px;
  }

  img,
  .volume,
  .download {
    display: none;
  }

  .controls {
    display: contents;
  }

  .info {
    grid-area: info;
  }

  .full {
    grid-area: full;
  }

  .prev {
    grid-area: prev;
  }

  .main {
    grid-area: main;
  }

  .next {
    grid-area: next;
  }

  .timeline {
    grid-area: time;
    min-width: 0;
  }

  .close {
    grid-area: close;
  }
}

/* En pantalla completa el móvil ofrece la descarga donde estaba el botón de ampliar:
   para salir ya hay uno arriba. */
@media (max-width: 900px), (max-height: 520px) {
  :global(html.is-immersive .player .full) {
    display: none;
  }

  :global(html.is-immersive .player .download) {
    display: grid;
    grid-area: full;
  }
}

.player {
  transition:
    opacity 0.6s,
    visibility 0.6s;
}

:global(html.is-idle .player) {
  visibility: hidden;
  opacity: 0;
}
</style>
