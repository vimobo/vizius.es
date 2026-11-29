const { arcade, simon } = globalThis

const t = arcade.setup({
  es: {
    title: 'Simón dice', level: 'Nivel', best: 'Mejor',
    red: 'Rojo', yellow: 'Amarillo', green: 'Verde', blue: 'Azul',
    help: 'Memoriza la secuencia y repítela. Cada nivel añade un color. Teclas 1 a 4.',
    ready: 'Pulsa «Empezar».', watch: 'Observa…', turn: 'Tu turno.', up: 'Pasas al nivel {n}.',
    lost: 'Has perdido en el nivel {n}.',
  },
  en: {
    title: 'Simon says', level: 'Level', best: 'Best',
    red: 'Red', yellow: 'Yellow', green: 'Green', blue: 'Blue',
    help: 'Memorise the sequence and repeat it. Each level adds a colour. Keys 1 to 4.',
    ready: 'Press “Start”.', watch: 'Watch…', turn: 'Your turn.', up: 'On to level {n}.',
    lost: 'You lost at level {n}.',
  },
})

const COLORS = { red: '#ff4d5a', yellow: '#ffd23f', green: '#44e08a', blue: '#3b7df5' }
const FLASH = 420
const GAP = 220

const el = (id) => document.getElementById(id)
let sequence = []
let step = 0
let listening = false
let best = 0
let run = 0 // cambia al reiniciar y deja sin efecto la secuencia anterior

const pads = Object.fromEntries(
  simon.PADS.map((name, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.style.setProperty('--pad', COLORS[name])
    button.textContent = i + 1
    button.setAttribute('aria-label', `${i + 1}: ${t(name)}`)
    button.disabled = true
    button.addEventListener('click', () => press(name))
    el('pads').append(button)
    return [name, button]
  }),
)

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const enable = (on) => Object.values(pads).forEach((button) => (button.disabled = !on))

function flash(name, ms) {
  pads[name].classList.add('lit')
  return wait(ms).then(() => pads[name].classList.remove('lit'))
}

async function showSequence() {
  const mine = run
  listening = false
  enable(false)
  await wait(700)
  for (const name of sequence) {
    if (mine !== run) return
    arcade.say(`${t('watch')} ${t(name)}`)
    await flash(name, FLASH)
    await wait(GAP)
  }
  if (mine !== run) return
  step = 0
  listening = true
  enable(true)
  arcade.say(t('turn'))
}

function nextLevel() {
  sequence = simon.extend(sequence)
  arcade.put('level', sequence.length)
  showSequence()
}

function press(name) {
  if (!listening) return
  flash(name, 160)
  const result = simon.press(sequence, step, name)
  if (result === 'next') {
    step += 1
  } else if (result === 'complete') {
    best = Math.max(best, sequence.length)
    arcade.put('best', best)
    arcade.say(t('up', { n: sequence.length + 1 }), 'good')
    listening = false
    enable(false)
    nextLevel()
  } else {
    listening = false
    enable(false)
    arcade.say(t('lost', { n: sequence.length }), 'bad')
    el('start').textContent = t('restart')
    el('start').focus()
  }
}

el('start').addEventListener('click', () => {
  run += 1
  sequence = []
  nextLevel()
})
addEventListener('keydown', (event) => {
  const name = simon.PADS[Number(event.key) - 1]
  if (name && !event.repeat) press(name)
})
arcade.say(t('ready'))
