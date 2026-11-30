<script setup>
// Datos de GitHub: las cifras cuentan y los gráficos se dibujan al bajar.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import github from '../../data/github.json'
import { reducedMotion } from '../../engine/stage.js'
import { formatDate, formatNumber, t } from '../../i18n/index.js'
import { activityLevel, toWeeks } from '../../lib/activity.js'
import { gsap, ScrollTrigger, scrollerOf, scrubbed, vReveal } from '../../scroll/reveal.js'
import { useCenterWatch } from '../../scroll/useCenterWatch.js'
import SkillsCards from './SkillsCards.vue'

const emit = defineEmits(['image'])
const root = ref(null)
const stats = ref(null)
const bars = ref(null)
const chart = ref(null)
const counted = ref(reducedMotion ? 1 : 0)

useCenterWatch(root, () => emit('image', null))

const { user, activity, languages } = github
const weeks = toWeeks(activity.counts)
const largest = Math.max(...languages.map((item) => item.share), 0.01)

const figures = computed(() =>
  [
    ['repos', user.publicRepos],
    ['commits', activity.total],
    ['days', activity.counts.filter(Boolean).length],
    ['followers', user.followers],
  ].map(([key, value]) => ({ key, value, shown: Math.round(value * counted.value) })),
)

const percent = (share) =>
  formatNumber(share, { style: 'percent', maximumFractionDigits: 1 })
const longDate = (iso) => formatDate(iso)

let context
onMounted(() => {
  if (reducedMotion) return
  context = gsap.context(() => {
    const update = (trigger) => (counted.value = trigger.progress)
    ScrollTrigger.create({
      trigger: stats.value,
      scroller: scrollerOf(stats.value),
      start: 'clamp(top 94%)',
      end: 'clamp(top 62%)',
      onUpdate: update,
      onRefresh: update,
    })
    gsap.from(bars.value.querySelectorAll('.fill'), {
      scaleX: 0,
      stagger: 0.12,
      ease: 'steps(12)',
      scrollTrigger: scrubbed(bars.value, 92, 58),
    })
    gsap.from(chart.value.querySelectorAll('.week'), {
      opacity: 0,
      scaleY: 0.1,
      stagger: 0.03,
      ease: 'steps(4)',
      scrollTrigger: scrubbed(chart.value, 94, 55),
    })
  }, root.value)
})
onBeforeUnmount(() => context?.revert())
</script>

<template>
  <section id="github" ref="root" class="github">
    <header v-reveal="'line'" class="head">
      <img :src="user.avatar.thumb" :alt="user.login" width="72" height="72" loading="lazy" />
      <div>
        <h2>{{ t('code.github.title') }} <span>@{{ user.login }}</span></h2>
        <p>{{ t('code.github.since', { date: formatDate(user.createdAt, { month: 'long', year: 'numeric' }) }) }}</p>
      </div>
      <a class="button" :href="user.url" target="_blank" rel="noopener">
        {{ t('code.github.profile') }} ↗
      </a>
    </header>

    <dl ref="stats" v-reveal="'block'" class="stats">
      <div v-for="figure in figures" :key="figure.key" class="stat">
        <dt>{{ t(`code.github.${figure.key}`) }}</dt>
        <dd>
          <span aria-hidden="true">{{ formatNumber(figure.shown) }}</span>
          <span class="sr-only">{{ formatNumber(figure.value) }}</span>
        </dd>
      </div>
    </dl>

    <article v-reveal="'rise'" class="card">
      <h3>{{ t('code.github.languages') }}</h3>
      <ul ref="bars" class="languages">
        <li v-for="item in languages" :key="item.name ?? 'other'">
          <span>{{ item.name ?? t('code.github.other') }}</span>
          <span class="track">
            <span class="fill" :style="{ width: `${(item.share / largest) * 100}%` }"></span>
          </span>
          <span class="share">{{ percent(item.share) }}</span>
        </li>
      </ul>
      <p class="note">{{ t('code.github.languagesNote') }}</p>
    </article>

    <SkillsCards />

    <article v-reveal="'rise'" class="card">
      <h3>{{ t('code.github.activity') }}</h3>
      <div
        ref="chart"
        class="chart"
        role="img"
        :aria-label="t('code.github.chart', { total: formatNumber(activity.total) })"
      >
        <div v-for="(week, i) in weeks" :key="i" class="week">
          <i v-for="(count, day) in week" :key="day" :class="`level-${activityLevel(count)}`"></i>
        </div>
      </div>
      <p class="legend" aria-hidden="true">
        {{ t('code.github.less') }}
        <i v-for="level in 5" :key="level" :class="`level-${level - 1}`"></i>
        {{ t('code.github.more') }}
      </p>
      <p class="note">
        {{ t('code.github.activityNote', { from: longDate(activity.from), to: longDate(activity.to) }) }}
        {{ t('code.github.updated', { date: longDate(github.generatedAt) }) }}
      </p>
    </article>
  </section>
</template>

<style scoped>
.github {
  display: grid;
  gap: 18px;
  padding-block: 56px;
}

.head,
.card,
.stat {
  background: rgba(3, 6, 14, 0.9);
  border: 1px solid rgba(92, 157, 255, 0.35);
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  padding: 18px;
}

.head img {
  border: 2px solid var(--code-bright);
}

.head div {
  flex: 1 1 180px;
}

h2 {
  margin: 0 0 6px;
  font-size: 1.5rem;
}

h2 span {
  font-size: 0.95rem;
  color: var(--code-alt);
}

h3 {
  margin: 0 0 16px;
  font-size: 1.05rem;
  color: var(--code-bright);
}

p {
  margin: 0;
  line-height: 1.6;
}

.head p,
.note {
  font-size: 0.78rem;
  opacity: 0.8;
}

.button {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  font-size: 0.8rem;
  font-weight: 700;
  color: #fff;
  text-decoration: none;
  background: var(--code);
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(128px, 1fr));
  gap: 12px;
  margin: 0;
}

.stat {
  display: flex;
  flex-direction: column-reverse;
  padding: 14px 16px;
}

dt {
  font-size: 0.72rem;
  opacity: 0.8;
}

dd {
  margin: 0 0 4px;
  font-size: 2rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--code-alt);
}

.card {
  padding: 20px;
}

.languages {
  display: grid;
  gap: 10px;
  margin: 0 0 14px;
  padding: 0;
  list-style: none;
}

.languages li {
  display: grid;
  grid-template-columns: 5.75rem minmax(0, 1fr) 3.875rem;
  align-items: center;
  gap: 12px;
  font-size: 0.8rem;
}

.track {
  height: 12px;
  background: rgba(92, 157, 255, 0.1);
}

.fill {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--code), var(--code-alt));
  transform-origin: 0 50%;
}

.share {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.chart {
  display: flex;
  gap: 2px;
}

.week {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  transform-origin: 50% 100%;
}

.chart i {
  aspect-ratio: 1;
}

.level-0 {
  background: rgba(92, 157, 255, 0.09);
}

.level-1 {
  background: #11316e;
}

.level-2 {
  background: #1d55c4;
}

.level-3 {
  background: #4b8bff;
}

.level-4 {
  background: #d9e8ff;
}

.legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  margin: 10px 0;
  font-size: 0.7rem;
}

.legend i {
  width: 10px;
  height: 10px;
}

@media (max-width: 520px) {
  .chart {
    gap: 1px;
  }

  .week {
    gap: 1px;
  }

  .languages li {
    grid-template-columns: 5.25rem minmax(0, 1fr) 3.375rem;
    gap: 8px;
  }
}
</style>
