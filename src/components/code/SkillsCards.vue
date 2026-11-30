<script setup>
// Lo que sé usar, con un dibujo por apartado: piezas que se ensamblan, una consulta que
// devuelve filas y dos sistemas pintados píxel a píxel. Los datos están en src/data/skills.json.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import skills from '../../data/skills.json'
import { reducedMotion } from '../../engine/stage.js'
import { t } from '../../i18n/index.js'
import { gsap, scrubbed, vReveal } from '../../scroll/reveal.js'

const QUERY = [...'SELECT * FROM databases;']
const KEYWORDS = ['SELECT', 'FROM']
// Qué letras de la consulta son palabras reservadas.
const reserved = new Set(
  KEYWORDS.flatMap((word) => {
    const at = QUERY.join('').indexOf(word)
    return [...word].map((_, i) => at + i)
  }),
)

// Cada letra del dibujo es un píxel del color que indica; el punto es un hueco.
const systems = skills.systems.map((system) => ({
  ...system,
  width: system.pixels[0].length,
  height: system.pixels.length,
  dots: system.pixels.flatMap((row, y) =>
    [...row].flatMap((key, x) => (key === '.' ? [] : [{ x, y, color: system.colors[key] }])),
  ),
}))

const root = ref(null)
const tiles = ref(null)
const query = ref(null)
const machines = ref(null)

let context
onMounted(() => {
  if (reducedMotion) return
  context = gsap.context(() => {
    // Las piezas llegan desordenadas y encajan a saltos.
    gsap.from(tiles.value.children, {
      x: () => gsap.utils.random(-48, 48, 8),
      y: () => gsap.utils.random(24, 72, 8),
      opacity: 0,
      scale: 0.5,
      stagger: { amount: 0.9, from: 'random' },
      ease: 'steps(6)',
      scrollTrigger: scrubbed(tiles.value, 96, 58),
    })

    // Se escribe la consulta y después responde fila a fila.
    gsap
      .timeline({ scrollTrigger: scrubbed(query.value, 90, 42) })
      .from(query.value.querySelectorAll('.char'), { opacity: 0, duration: 0.01, stagger: 0.04 })
      .from(query.value.querySelector('.head-row'), { opacity: 0, duration: 0.15 })
      .from(query.value.querySelectorAll('.row'), {
        x: -32,
        opacity: 0,
        duration: 0.35,
        stagger: 0.22,
        ease: 'steps(5)',
      })
      .from(
        query.value.querySelectorAll('.disk i'),
        { scaleX: 0, duration: 0.15, stagger: 0.05, ease: 'steps(3)' },
        '<0.15',
      )
      .from(query.value.querySelector('.count'), { opacity: 0, duration: 0.2 })

    machines.value.querySelectorAll('.machine').forEach((machine) => {
      gsap
        .timeline({ scrollTrigger: scrubbed(machine, 94, 50) })
        .from(machine.querySelectorAll('rect'), {
          opacity: 0,
          scale: 0,
          transformOrigin: '50% 50%',
          duration: 0.2,
          stagger: { amount: 1, from: 'random' },
          ease: 'steps(2)',
        })
        .from(machine.querySelector('.output'), { opacity: 0, x: -18, duration: 0.3, ease: 'steps(4)' })
    })
  }, root.value)
})
onBeforeUnmount(() => context?.revert())
</script>

<template>
  <div ref="root" class="skills">
    <article v-reveal="'rise'" class="card">
      <h3>{{ t('code.skills.tools') }}</h3>
      <div class="board">
        <ul ref="tiles" class="tiles">
          <li
            v-for="(tool, i) in skills.tools"
            :key="tool.name"
            class="tile"
            :style="{ '--tone': tool.color, '--i': i }"
          >
            <span class="number" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
            <b aria-hidden="true">{{ tool.symbol }}</b>
            <span class="name">{{ tool.name }}</span>
          </li>
        </ul>
      </div>
    </article>

    <article v-reveal="'rise'" class="card card--query">
      <h3>{{ t('code.skills.databases') }}</h3>
      <div ref="query">
        <p class="query" aria-hidden="true">
          <b>&gt;</b>
          <span
            v-for="(char, i) in QUERY"
            :key="i"
            class="char"
            :class="{ keyword: reserved.has(i) }"
          >{{ char }}</span>
          <span class="caret"></span>
        </p>
        <table>
          <thead>
            <tr class="head-row">
              <th scope="col">{{ t('code.skills.name') }}</th>
              <th scope="col">{{ t('code.skills.model') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="database in skills.databases"
              :key="database.name"
              class="row"
              :style="{ '--tone': database.color }"
            >
              <th scope="row">
                <span class="disk" aria-hidden="true"><i></i><i></i><i></i></span>
                {{ database.name }}
              </th>
              <td><span class="model">{{ database.model }}</span></td>
            </tr>
          </tbody>
        </table>
        <p class="count">{{ t('code.skills.rows', { n: skills.databases.length }) }}</p>
      </div>
    </article>

    <article v-reveal="'rise'" class="card">
      <h3>{{ t('code.skills.systems') }}</h3>
      <ul ref="machines" class="machines">
        <li v-for="system in systems" :key="system.name" class="machine">
          <p class="command" aria-hidden="true">
            <b>{{ system.prompt }}</b> {{ system.command }}
          </p>
          <div class="screen" aria-hidden="true">
            <svg :viewBox="`0 0 ${system.width} ${system.height}`" shape-rendering="crispEdges">
              <rect
                v-for="dot in system.dots"
                :key="`${dot.x}-${dot.y}`"
                :x="dot.x"
                :y="dot.y"
                width="1.02"
                height="1.02"
                :fill="dot.color"
              />
            </svg>
          </div>
          <p class="output">{{ system.name }}<span class="caret" aria-hidden="true"></span></p>
        </li>
      </ul>
    </article>
  </div>
</template>

<style scoped>
.skills {
  display: grid;
  gap: 18px;
}

.card {
  padding: 20px;
  background: rgba(3, 6, 14, 0.9);
  border: 1px solid rgba(92, 157, 255, 0.35);
}

h3 {
  margin: 0 0 16px;
  font-size: 1.05rem;
  color: var(--code-bright);
}

p {
  margin: 0;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Frameworks y herramientas: una tabla periódica de piezas. */
.board {
  container-type: inline-size;
}

.tiles {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.tile {
  position: relative;
  display: grid;
  align-content: space-between;
  justify-items: center;
  gap: 6px;
  min-height: 6.4rem;
  padding: 8px 4px 10px;
  text-align: center;
  background: rgba(92, 157, 255, 0.07);
  border: 1px solid rgba(92, 157, 255, 0.3);
  overflow: hidden;
}

/* El color de cada tecnología: una línea que se enciende por turnos. */
.tile::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: var(--tone);
  animation: power 5s steps(5) infinite;
  animation-delay: calc(var(--i) * 0.5s);
}

.tile::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--tone);
  opacity: 0;
  transform: translateY(100%);
  transition:
    transform 0.25s steps(5),
    opacity 0.25s steps(5);
  pointer-events: none;
}

.number {
  justify-self: start;
  padding-left: 2px;
  font-size: 0.6rem;
  opacity: 0.55;
}

.tile b {
  font-size: 1.7rem;
  line-height: 1;
  color: var(--tone);
}

.name {
  font-size: 0.68rem;
  line-height: 1.35;
}

@media (hover: hover) {
  .tile:hover {
    border-color: var(--tone);
  }

  .tile:hover::after {
    opacity: 0.18;
    transform: none;
  }
}

/* Columna estrecha: dos columnas, con el símbolo al lado del nombre. */
@container (max-width: 330px) {
  .tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .tile {
    grid-template-columns: 2.4rem minmax(0, 1fr);
    align-content: center;
    align-items: center;
    justify-items: start;
    min-height: 3.4rem;
    padding: 8px 10px;
    text-align: left;
  }

  .number {
    display: none;
  }

  .tile b {
    font-size: 1.3rem;
  }
}

/* Bases de datos: una consola con su consulta y el resultado. */
.query {
  margin-bottom: 14px;
  padding: 12px 14px;
  font-size: 0.82rem;
  white-space: pre-wrap;
  background: rgba(92, 157, 255, 0.1);
  border-left: 3px solid var(--code-bright);
}

.query > b {
  margin-right: 0.6em;
  color: var(--code-alt);
}

.keyword {
  font-weight: 700;
  color: var(--code-bright);
}

.caret {
  display: inline-block;
  width: 0.55em;
  height: 1em;
  margin-left: 3px;
  vertical-align: text-bottom;
  background: var(--code-alt);
  animation: blink 1.1s steps(1) infinite;
}

table {
  width: 100%;
  font-size: 0.82rem;
  border-collapse: collapse;
}

th,
td {
  padding: 10px 12px;
  text-align: left;
  border: 1px solid rgba(92, 157, 255, 0.25);
}

thead th {
  font-size: 0.68rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--code-alt);
}

td {
  width: 7rem;
}

tbody th {
  font-weight: 700;
}

.disk {
  display: inline-grid;
  gap: 2px;
  width: 18px;
  margin-right: 10px;
  vertical-align: middle;
}

.disk i {
  height: 4px;
  background: var(--tone);
  transform-origin: 0 50%;
}

.disk i:nth-child(2) {
  opacity: 0.75;
}

.disk i:nth-child(3) {
  opacity: 0.5;
}

.model {
  display: inline-block;
  padding: 2px 8px;
  font-size: 0.7rem;
  border: 1px solid var(--tone);
}

.count {
  margin-top: 10px;
  font-size: 0.72rem;
  opacity: 0.7;
}

/* Sistemas: dos pantallas con su dibujo en píxeles. */
.machines {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.machine {
  display: grid;
  gap: 12px;
  padding: 12px;
  border: 1px solid rgba(92, 157, 255, 0.3);
}

.command {
  overflow: hidden;
  font-size: 0.72rem;
  white-space: nowrap;
  opacity: 0.85;
}

.command b {
  color: var(--code-alt);
}

.screen {
  position: relative;
  display: grid;
  place-items: center;
  padding: 14px 0;
  background:
    linear-gradient(rgba(92, 157, 255, 0.09) 1px, transparent 1px) 0 0 / 100% 8px,
    rgba(92, 157, 255, 0.04);
  overflow: hidden;
}

/* Un barrido de pantalla antigua. */
.screen::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent 40%, rgba(207, 224, 255, 0.14) 50%, transparent 60%);
  transform: translateY(-100%);
  animation: scan 3.6s steps(24) infinite;
}

svg {
  height: 6.5rem;
  max-width: 80%;
}

.output {
  font-size: 1.05rem;
  font-weight: 700;
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}

@keyframes power {
  0%,
  30%,
  100% {
    opacity: 0.45;
    transform: scaleX(1);
  }
  10% {
    opacity: 1;
    transform: scaleX(0.2);
  }
  20% {
    opacity: 1;
    transform: scaleX(1);
  }
}

@keyframes scan {
  to {
    transform: translateY(100%);
  }
}
</style>
