<script setup>
// Logotipo propio: la misma geometría con trazo recto y con trazo curvo.
// La barra recorta cada versión, así que las letras cambian de estilo al cruzarla.
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useSplitFrame } from '../composables/useSplitFrame.js'
import { t } from '../i18n/index.js'

defineProps({ compact: Boolean, revealed: Boolean })

const GAP = 28
const GLYPHS = [
  { w: 76, sharp: 'M0 0 L38 100 L76 0', soft: 'M0 0 C14 40 24 100 38 100 C52 100 62 40 76 0' },
  { w: 12, sharp: 'M6 0 V100', soft: 'M6 0 V100' },
  {
    w: 68,
    sharp: 'M0 0 H68 L0 100 H68',
    soft: 'M0 0 H50 C72 0 70 14 56 28 L12 72 C-2 86 -2 100 18 100 H68',
  },
  { w: 12, sharp: 'M6 0 V100', soft: 'M6 0 V100' },
  { w: 70, sharp: 'M0 0 V100 H70 V0', soft: 'M0 0 V64 C0 112 70 112 70 64 V0' },
  {
    w: 68,
    sharp: 'M68 18 V0 H0 V50 H68 V100 H0 V82',
    soft: 'M64 10 C50 -4 2 -4 2 26 C2 52 66 46 66 74 C66 104 14 104 2 90',
  },
  { w: 60, underscore: true },
  { w: 76, sharp: 'M0 0 L76 100 M76 0 L0 100', soft: 'M0 0 C30 24 46 76 76 100 M76 0 C46 24 30 76 0 100' },
]

let offset = 0
const glyphs = GLYPHS.map((glyph) => {
  const placed = { ...glyph, x: offset }
  offset += glyph.w + GAP
  return placed
})
const viewBox = `-16 -18 ${offset - GAP + 32} 140`
const WAVE = 'M-40 94 q10 -18 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0'

const codeLayer = ref(null)
const musicLayer = ref(null)

useSplitFrame((value) => {
  codeLayer.value.style.clipPath = `inset(0 ${(1 - value) * 100}% 0 0)`
  musicLayer.value.style.clipPath = `inset(0 0 0 ${value * 100}%)`
})
</script>

<template>
  <div class="wordmark" :class="{ 'is-compact': compact, 'is-hidden': !revealed }">
    <div ref="codeLayer" class="layer layer--code" aria-hidden="true">
      <svg :viewBox="viewBox">
        <g
          v-for="(glyph, i) in glyphs"
          :key="i"
          :transform="`translate(${glyph.x} 0)`"
          :style="{ '--i': i }"
        >
          <path v-if="glyph.underscore" class="cursor" d="M0 100 H60" />
          <template v-else>
            <path class="halo draw" :d="glyph.sharp" pathLength="1" />
            <path class="core draw" :d="glyph.sharp" pathLength="1" />
          </template>
        </g>
      </svg>
    </div>

    <div ref="musicLayer" class="layer layer--music" aria-hidden="true">
      <svg :viewBox="viewBox">
        <defs>
          <linearGradient id="mark-warm" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="108">
            <stop offset="0" stop-color="#f04e4c" />
            <stop offset="0.55" stop-color="#f04e4c" />
            <stop offset="1" stop-color="#d44442" />
          </linearGradient>
          <clipPath id="mark-wave">
            <rect x="-6" y="60" width="72" height="60" />
          </clipPath>
        </defs>
        <g
          v-for="(glyph, i) in glyphs"
          :key="i"
          :transform="`translate(${glyph.x} 0)`"
          :style="{ '--i': i }"
        >
          <g v-if="glyph.underscore" clip-path="url(#mark-wave)">
            <path class="core wave" :d="WAVE" />
          </g>
          <template v-else>
            <path class="halo draw" :d="glyph.soft" pathLength="1" />
            <path class="core draw" :d="glyph.soft" pathLength="1" />
          </template>
        </g>
      </svg>
    </div>

    <RouterLink v-if="compact" class="home-link" to="/" :aria-label="t('mark.home')" />
  </div>
</template>

<style scoped>
.wordmark {
  --width: min(560px, 78vw, 110dvh);
  position: fixed;
  inset: 0;
  z-index: 30;
  pointer-events: none;
}

.layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

svg {
  position: absolute;
  top: 0;
  left: 0;
  width: var(--width);
  overflow: visible;
  transform: translate(calc(50vw - 50%), max(20px, 9dvh));
  transform-origin: 0 0;
  transition: transform 0.7s cubic-bezier(0.7, 0, 0.2, 1);
}

.is-compact svg {
  transform: translate(56px, max(14px, env(safe-area-inset-top))) scale(0.28);
}

path {
  fill: none;
}

.layer--code .core,
.cursor {
  stroke: #eef4ff;
  stroke-width: 11;
  stroke-linecap: square;
}

.layer--code .halo {
  stroke: var(--code);
  stroke-width: 24;
  stroke-linecap: square;
  opacity: 0.2;
}

.cursor {
  stroke: var(--code-bright);
  animation: blink 1.1s steps(1) infinite;
}

.layer--music .core,
.layer--music .halo {
  stroke: url(#mark-warm);
  stroke-width: 11;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.layer--music .halo {
  stroke-width: 26;
  opacity: 0.18;
}

.wave {
  animation: flow 1.4s linear infinite;
}

/* Entrada: las letras se trazan una a una, a saltos o fluidas según el lado. */
.draw {
  stroke-dasharray: 1;
  stroke-dashoffset: 0;
  transition:
    stroke-dashoffset 0.75s,
    opacity 0.15s;
  transition-delay: calc(var(--i) * 65ms);
}

.layer--code .draw {
  transition-timing-function: steps(9, end), linear;
}

.layer--music .draw {
  transition-timing-function: cubic-bezier(0.45, 0, 0.2, 1), linear;
}

.wordmark.is-hidden .draw {
  stroke-dashoffset: 1;
  opacity: 0;
  transition: none;
}

.wordmark.is-hidden .cursor,
.wordmark.is-hidden .wave {
  opacity: 0;
  animation: none;
}

.home-link {
  position: absolute;
  top: max(10px, env(safe-area-inset-top));
  left: 52px;
  width: calc(var(--width) * 0.28 + 8px);
  height: 44px;
  pointer-events: auto;
}

/* En pantallas pequeñas la barra va pegada al borde y el logotipo se arrima a él. */
@media (max-width: 900px), (max-height: 520px) {
  .is-compact svg {
    transform: translate(var(--dock), max(14px, env(safe-area-inset-top))) scale(0.28);
  }

  .home-link {
    left: calc(var(--dock) - 4px);
  }
}

/* En móvil el logotipo grande baja para no tocar el selector de idioma. */
@media (max-width: 640px) and (orientation: portrait) {
  .wordmark:not(.is-compact) svg {
    transform: translate(calc(50vw - 50%), max(72px, 11dvh));
  }
}

@keyframes blink {
  50% {
    opacity: 0.1;
  }
}

@keyframes flow {
  to {
    transform: translateX(40px);
  }
}
</style>
