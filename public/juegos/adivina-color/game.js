const { arcade, colorGuess } = globalThis

const t = arcade.setup({
  es: {
    title: 'Adivina el color', hits: 'Aciertos', misses: 'Fallos', streak: 'Racha',
    help: 'Lee el código RGB (rojo, verde y azul, de 0 a 255) y pulsa el cuadrado de ese color.',
    ready: '¿Cuál es este color?', win: '¡Has acertado!', lose: 'No era ese. El correcto tiene borde verde.',
    swatch: 'Color número {n}',
  },
  en: {
    title: 'Guess the colour', hits: 'Right', misses: 'Wrong', streak: 'Streak',
    help: 'Read the RGB code (red, green and blue, 0 to 255) and press the square with that colour.',
    ready: 'Which colour is this?', win: 'Correct!', lose: 'Not that one. The right one has a green border.',
    swatch: 'Colour number {n}',
  },
})

const PAUSE = 1400 // ms para ver la solución antes de la siguiente ronda

const el = (id) => document.getElementById(id)
const score = { hits: 0, misses: 0, streak: 0 }
let current

const buttons = Array.from({ length: colorGuess.COUNT }, (_, i) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-label', t('swatch', { n: i + 1 }))
  button.addEventListener('click', () => choose(i))
  el('swatches').append(button)
  return button
})

function next() {
  current = colorGuess.round()
  el('code').textContent = current.colors[current.answer]
  buttons.forEach((button, i) => {
    button.style.setProperty('--swatch', current.colors[i])
    button.disabled = false
    button.className = ''
  })
  arcade.say(t('ready'))
}

function choose(i) {
  const right = i === current.answer
  score[right ? 'hits' : 'misses'] += 1
  score.streak = right ? score.streak + 1 : 0
  for (const key of Object.keys(score)) arcade.put(key, score[key])
  buttons.forEach((button) => (button.disabled = true))
  buttons[current.answer].classList.add('answer')
  arcade.say(t(right ? 'win' : 'lose'), right ? 'good' : 'bad')
  setTimeout(next, PAUSE)
}

next()
