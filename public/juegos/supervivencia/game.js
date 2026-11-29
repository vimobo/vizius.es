const { arcade, survival } = globalThis

const t = arcade.setup({
  es: {
    title: 'Supervivencia', time: 'Tiempo', points: 'Puntos', life: 'Vida', food: 'Comida',
    explore: 'Explorar', eat: 'Comer', heal: 'Poción',
    help: 'Aguanta 60 segundos sin quedarte sin vida ni comida. Explora para encontrar recursos y monedas.',
    ready: 'Pulsa «Empezar» para jugar.', go: 'Explora para encontrar comida.',
    enemy: 'Te ataca un enemigo: pierdes {damage} de vida.', trap: 'Has caído en una trampa: pierdes 20 de vida.',
    potion: 'Consigues una poción.', meal: 'Consigues comida.', coins: '+1000 puntos.',
    won: '¡Has sobrevivido! Puntuación final: {points}.', lost: 'Has perdido. Puntuación final: {points}.',
  },
  en: {
    title: 'Survival', time: 'Time', points: 'Points', life: 'Health', food: 'Food',
    explore: 'Explore', eat: 'Eat', heal: 'Potion',
    help: 'Last 60 seconds without running out of health or food. Explore to find supplies and coins.',
    ready: 'Press “Start” to play.', go: 'Explore to find food.',
    enemy: 'An enemy attacks: you lose {damage} health.', trap: 'You fell into a trap: you lose 20 health.',
    potion: 'You found a potion.', meal: 'You found food.', coins: '+1000 points.',
    won: 'You survived! Final score: {points}.', lost: 'You lost. Final score: {points}.',
  },
})

const ICONS = {
  enemy: ['0100000010', '0010000100', '0111111110', '1101111011', '1111111111', '1011111101', '1010000101', '0001001000'],
  trap: ['0000000000', '1000110001', '1100110011', '1100110011', '1110110111', '1111111111', '1111111111', '0000000000'],
  potion: ['0001111000', '0000110000', '0000110000', '0001111000', '0011111100', '0111111110', '0111111110', '0011111100'],
  meal: ['0000011000', '0000110000', '0011101100', '0111111110', '1111111111', '1111111111', '0111111110', '0011001100'],
  coins: ['0001111000', '0011111100', '0110110110', '0110100110', '0110010110', '0110110110', '0011111100', '0001111000'],
}
const TONE = { enemy: 'bad', trap: 'bad', potion: 'good', meal: 'good', coins: 'good' }

const el = (id) => document.getElementById(id)
let state = survival.create()
let running = false
let timer = 0

function paint() {
  for (const key of ['life', 'food', 'points', 'time', 'meals', 'potions']) arcade.put(key, state[key])
  el('life-bar').value = state.life
  el('food-bar').value = state.food
  el('explore').disabled = !running
  el('eat').disabled = !running || !state.meals
  el('heal').disabled = !running || !state.potions
}

function check() {
  const result = survival.outcome(state)
  if (!result) return paint()
  running = false
  clearInterval(timer)
  arcade.say(t(result, { points: state.points }), result === 'won' ? 'good' : 'bad')
  el('start').textContent = t('restart')
  paint()
  el('start').focus()
}

function start() {
  clearInterval(timer)
  state = survival.create()
  running = true
  el('scene').innerHTML = ''
  el('scene').dataset.tone = ''
  arcade.say(t('go'))
  timer = setInterval(() => {
    state = survival.tick(state)
    check()
  }, 1000)
  paint()
  el('explore').focus()
}

function explore() {
  if (!running) return
  const event = arcade.pick(survival.EVENTS)
  const damage = survival.enemyDamage(state.time)
  state = survival.explore(state, event)
  el('scene').innerHTML = arcade.icon(ICONS[event])
  el('scene').dataset.tone = TONE[event]
  arcade.say(t(event, { damage }), TONE[event])
  check()
}

function consume(action) {
  if (!running) return
  state = survival[action](state)
  check()
}

el('start').addEventListener('click', start)
el('explore').addEventListener('click', explore)
el('eat').addEventListener('click', () => consume('eat'))
el('heal').addEventListener('click', () => consume('heal'))
addEventListener('keydown', (event) => {
  const action = { e: explore, c: () => consume('eat'), p: () => consume('heal') }[event.key.toLowerCase()]
  if (action && !event.repeat && !event.ctrlKey && !event.metaKey) action()
})

arcade.say(t('ready'))
paint()
