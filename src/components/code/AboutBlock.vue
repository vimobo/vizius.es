<script setup>
// Presentación en una ventana de terminal que se ensambla al llegar.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import github from '../../data/github.json'
import profile from '../../data/profile.json'
import { reducedMotion } from '../../engine/stage.js'
import { t, tr } from '../../i18n/index.js'
import { gsap } from '../../scroll/reveal.js'
import { useCenterWatch } from '../../scroll/useCenterWatch.js'

const emit = defineEmits(['image'])
const root = ref(null)
const command = [...'whoami']

useCenterWatch(root, () => emit('image', github.user.avatar))

let context
onMounted(() => {
  if (reducedMotion) return
  context = gsap.context(() => {
    gsap
      .timeline({ delay: 0.25 })
      .from('.window', { scaleY: 0.04, opacity: 0, duration: 0.5, ease: 'steps(8)' })
      .from('.char', { opacity: 0, duration: 0.01, stagger: 0.07 })
      .from('.piece', { x: -28, opacity: 0, duration: 0.35, ease: 'steps(5)', stagger: 0.14 })
  }, root.value)
})
onBeforeUnmount(() => context?.revert())
</script>

<template>
  <section id="about" ref="root" class="about">
    <div class="window">
      <div class="bar" aria-hidden="true"><i></i><i></i><i></i><span>~/vizius_x</span></div>
      <div class="body">
        <p class="prompt" aria-hidden="true">
          <b>$</b> <span v-for="(char, i) in command" :key="i" class="char">{{ char }}</span>
          <span class="caret"></span>
        </p>
        <h2 class="piece">{{ t('code.about.title') }}</h2>
        <p class="piece name">
          <strong>{{ profile.name }}</strong>
          <span v-if="profile.showRealName && github.user.name">{{ github.user.name }}</span>
        </p>
        <p v-for="(paragraph, i) in tr({ ...profile.about })" :key="i" class="piece">
          {{ paragraph }}
        </p>
        <p v-if="github.user.location" class="piece location">
          {{ t('code.about.location') }}: <b>{{ github.user.location }}</b>
        </p>
      </div>
    </div>
    <p class="hint">{{ t('code.about.scroll') }} ↓</p>
  </section>
</template>

<style scoped>
.about {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 24px;
  min-height: var(--screen);
  padding-block: 8px;
}

.window {
  background: rgba(3, 6, 14, 0.9);
  border: 1px solid rgba(92, 157, 255, 0.55);
  transform-origin: 50% 0;
}

.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  font-size: 0.72rem;
  background: rgba(92, 157, 255, 0.12);
}

.bar i {
  width: 10px;
  height: 10px;
  background: var(--code);
}

.bar i:nth-child(2) {
  background: var(--code-alt);
}

.bar i:nth-child(3) {
  background: #eef4ff;
}

.bar span {
  margin-left: auto;
  opacity: 0.7;
}

.body {
  padding: 22px 24px 26px;
}

p {
  margin: 0 0 14px;
  line-height: 1.7;
}

.prompt b {
  color: var(--code-alt);
}

.caret {
  display: inline-block;
  width: 0.6em;
  height: 1.1em;
  vertical-align: text-bottom;
  background: var(--code-alt);
  animation: blink 1.1s steps(1) infinite;
}

h2 {
  margin: 0 0 10px;
  font-size: clamp(1.6rem, 4vw, 2.5rem);
  color: #eef4ff;
}

.name {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 12px;
}

.name strong {
  font-size: 1.15rem;
  color: var(--code-bright);
}

.location {
  margin-bottom: 0;
  font-size: 0.85rem;
}

.hint {
  margin: 0;
  font-size: 0.75rem;
  letter-spacing: 0.14em;
  text-align: center;
  text-transform: uppercase;
  color: var(--code-alt);
  animation: nudge 1.6s steps(4) infinite alternate;
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}

@keyframes nudge {
  to {
    transform: translateY(8px);
  }
}
</style>
