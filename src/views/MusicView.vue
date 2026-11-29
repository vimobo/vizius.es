<script setup>
// Sección Música: la portada elegida hace de fondo y reacciona al sonido.
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import BookingBlock from '../components/music/BookingBlock.vue'
import DiscographyBlock from '../components/music/DiscographyBlock.vue'
import EventsBlock from '../components/music/EventsBlock.vue'
import IntroBlock from '../components/music/IntroBlock.vue'
import VideosBlock from '../components/music/VideosBlock.vue'
import SiteFooter from '../components/SiteFooter.vue'
import { webglFailed } from '../composables/useEngineStatus.js'
import { useImageStage } from '../composables/useImageStage.js'
import music from '../data/music.json'
import releases from '../data/releases.json'
import { t } from '../i18n/index.js'
import { newestFirst } from '../lib/music.js'
import { immersive } from '../music/immersive.js'
import { current, mediaElement, player } from '../music/player.js'
import { vReveal } from '../scroll/reveal.js'
import { useSmoothScroll } from '../scroll/useSmoothScroll.js'

const SETTLE = 200 // ms quieto antes de cambiar de portada

const route = useRoute()
const scroller = ref(null)
const content = ref(null)
const frame = ref(null)
const focused = shallowRef(music.covers[newestFirst(releases)[0].slug] ?? null)

// Mientras suena algo manda su portada (o su vídeo); si no, lo que se esté mirando.
const image = computed(() => {
  const track = current.value
  // En pantalla completa manda la canción elegida, también en pausa.
  if (!track || (!player.playing && !immersive.active)) return focused.value
  if (!track.video) return music.covers[track.release]
  // El vídeo se dibuja con partículas, con la miniatura de base.
  return {
    ...music.thumbs[track.youtube],
    slug: track.slug,
    aspect: track.width / track.height,
    video: mediaElement(),
  }
})
useImageStage(frame, image)
const { scrollTo } = useSmoothScroll(scroller, content)

let timer = 0
function show(next) {
  clearTimeout(timer)
  timer = setTimeout(() => (focused.value = next ?? null), SETTLE)
}
onBeforeUnmount(() => clearTimeout(timer))

const PARTS = ['intro', 'discography', 'sessions', 'clips', 'events', 'bookings']
const goTo = (part) => scrollTo(content.value.querySelector(`#${part}`))

// Enlace directo a un apartado: /music#bookings
let jump = 0
onMounted(() => {
  const part = route.hash.slice(1)
  if (PARTS.includes(part)) jump = setTimeout(() => goTo(part), 600)
})
onBeforeUnmount(() => clearTimeout(jump))
</script>

<template>
  <main class="music" data-clip="music" :class="{ 'is-immersive': immersive.active }">
    <h1 class="sr-only">{{ t('music.heading') }}</h1>

    <div ref="frame" class="frame">
      <img v-if="webglFailed && image" :src="image.thumb" alt="" />
    </div>

    <nav class="parts" :aria-label="t('music.nav.label')">
      <button
        v-for="part in PARTS"
        :key="part"
        type="button"
        :class="{ booking: part === 'bookings' }"
        @click="goTo(part)"
      >
        {{ t(`music.nav.${part}`) }}
      </button>
    </nav>

    <div
      ref="scroller"
      class="scroller"
      data-scroller
      tabindex="-1"
      role="region"
      :aria-label="t('home.music')"
    >
      <div ref="content" class="content">
        <IntroBlock @image="show" @go="goTo" />
        <DiscographyBlock @image="show" />
        <VideosBlock @image="show" />
        <EventsBlock @image="show" @go="goTo" />
        <BookingBlock />

        <div v-reveal="'rise'" class="end">
          <p>{{ t('code.end.title') }}</p>
          <RouterLink class="end-link end-link--code" to="/code">
            &lt;/&gt; {{ t('music.toCode') }}
          </RouterLink>
          <RouterLink class="end-link" to="/">{{ t('section.back') }}</RouterLink>
        </div>

        <SiteFooter world="music" />
      </div>
    </div>
  </main>
</template>

<style scoped>
.music {
  --top: 120px; /* logotipo, idioma y navegación */
  --column: min(40rem, 52vw);
  --gutter: max(60px, 5vw); /* deja sitio a la barra anclada */
  position: fixed;
  inset: 0;
  z-index: 10;
  font-family: var(--font-music);
}

.music::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: calc(var(--top) + 24px);
  background: linear-gradient(rgba(5, 1, 2, 0.92) 55%, transparent);
  pointer-events: none;
}

.scroller {
  position: absolute;
  inset: var(--top) 0 var(--player, 0px);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  outline: none;
  scrollbar-width: thin;
  scrollbar-color: rgba(240, 78, 76, 0.5) transparent;
  mask-image: linear-gradient(transparent, #000 18px);
}

.content {
  width: var(--column);
  margin-left: var(--gutter);
}

.frame {
  position: absolute;
  top: var(--top);
  right: 40px;
  bottom: calc(32px + var(--player, 0px));
  left: calc(var(--gutter) + var(--column) + 32px);
  pointer-events: none;
}

.frame img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.parts {
  position: absolute;
  top: 66px;
  left: var(--gutter);
  z-index: 1;
  display: flex;
  gap: 8px;
  max-width: calc(100vw - var(--gutter) - 16px);
  padding-bottom: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}

.parts button {
  flex: none;
  min-height: 44px;
  padding: 0 16px;
  font: 600 0.74rem var(--font-music);
  color: var(--text);
  background: rgba(14, 3, 6, 0.88);
  border: 1px solid rgba(240, 78, 76, 0.45);
  border-radius: 99px;
  cursor: pointer;
}

.parts button.booking {
  color: var(--on-music);
  background: var(--music);
  border-color: var(--music);
}

.parts button:hover,
.parts button:focus-visible {
  border-color: #fff;
  outline: none;
}

/* Hacia dentro: la fila se desplaza y recortaría un anillo exterior. */
.parts button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: -5px;
}

.end {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-content: center;
  align-items: center;
  justify-content: center;
  min-height: 36dvh;
}

.end p {
  width: 100%;
  margin: 0 0 6px;
  font-size: 1.2rem;
  text-align: center;
}

.end-link {
  display: inline-flex;
  align-items: center;
  min-height: 46px;
  padding: 0 20px;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text);
  text-decoration: none;
  background: rgba(14, 3, 6, 0.88);
  border: 1px solid rgba(240, 78, 76, 0.55);
  border-radius: 99px;
}

.end-link--code {
  font-family: var(--font-code);
  color: #fff;
  background: var(--code);
  border-color: var(--code);
  border-radius: 0;
}

@media (max-width: 900px) and (orientation: portrait) {
  .music {
    --frame: 26dvh;
  }

  .frame {
    right: var(--dock);
    bottom: auto;
    left: var(--dock);
    height: var(--frame);
  }

  .scroller {
    top: calc(var(--top) + var(--frame) + 8px);
  }

  .content {
    width: auto;
    margin: 0 var(--dock);
  }

  .parts {
    left: var(--dock);
    max-width: calc(100vw - var(--dock) * 2);
  }

  .parts button.booking {
    order: -1;
  }
}

/* Pantallas pequeñas: el mismo margen a los dos lados. */
@media (max-width: 900px), (max-height: 520px) {
  .music {
    --gutter: var(--dock);
  }

  .frame {
    right: var(--dock);
  }

  /* Una barra de desplazamiento visible restaría ancho solo por la derecha. */
  .scroller {
    scrollbar-width: none;
  }
}

/* Con el reproductor, la imagen cede parte de su alto. */
@media (max-height: 640px) and (orientation: portrait) {
  .music {
    --frame: calc(26dvh - var(--player, 0px) * 0.4);
  }
}

@media (max-height: 520px) {
  .music {
    --top: 64px;
  }

  .parts {
    top: 11px;
    left: 200px;
    max-width: calc(100vw - var(--dock) - 300px); /* hasta el selector de idioma */
  }
}

/* Pantalla completa: la imagen ocupa el centro y el contenido se aparta. */
.music.is-immersive::before {
  display: none;
}

.music.is-immersive .parts,
.music.is-immersive .scroller {
  visibility: hidden;
}

.music.is-immersive .frame {
  top: max(70px, 8dvh);
  right: 5vw;
  bottom: calc(var(--player) + clamp(76px, 13dvh, 130px));
  left: 5vw;
  height: auto;
}

@media (max-height: 520px) {
  .music.is-immersive .frame {
    top: 12px;
    right: 150px;
    bottom: calc(var(--player) + 42px);
    left: 150px;
  }
}
</style>
