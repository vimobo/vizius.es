const { arcade, hangman } = globalThis

const t = arcade.setup({
  es: {
    title: 'Ahorcado', lives: 'Vidas', won: 'Ganadas', category: 'Categoría: ciudades de España. Puedes usar el teclado.',
    ready: 'Elige una letra.', good: '¡La {letter} está!', bad: 'No hay ninguna {letter}.',
    win: '¡Has ganado!', lose: 'Has perdido. Era {word}.',
    shown: 'Palabra: {word}', blank: 'hueco', space: 'espacio',
  },
  en: {
    title: 'Hangman', lives: 'Lives', won: 'Won', category: 'Category: Spanish cities. You can use the keyboard.',
    ready: 'Pick a letter.', good: 'There is a {letter}!', bad: 'There is no {letter}.',
    win: 'You won!', lose: 'You lost. It was {word}.',
    shown: 'Word: {word}', blank: 'blank', space: 'space',
  },
})

const el = (id) => document.getElementById(id)
let state
let wins = 0
let last = ''

const buttons = Object.fromEntries(
  hangman.LETTERS.map((letter) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = letter
    button.addEventListener('click', () => play(letter))
    el('letters').append(button)
    return [letter, button]
  }),
)

function paint() {
  const over = hangman.outcome(state)
  const known = (char) => state.tried.includes(char)
  const word = el('word')
  word.innerHTML = state.word
    .split(' ')
    .map((part) => {
      const cells = [...part].map((char) =>
        known(char) ? `<b>${char}</b>` : `<b class="${over ? 'missed' : ''}">${over ? char : ''}</b>`,
      )
      return `<span aria-hidden="true">${cells.join('')}</span>`
    })
    .join('')
  const spoken = [...state.word].map((c) => (c === ' ' ? t('space') : known(c) ? c : t('blank'))).join(', ')
  word.insertAdjacentHTML('beforeend', `<em class="sr">${t('shown', { word: spoken })}</em>`)
  arcade.put('lives', state.lives)
  el('meter').innerHTML = Array.from({ length: hangman.LIVES }, (_, i) =>
    `<i class="${i < state.lives ? '' : 'lost'}"></i>`).join('')
  for (const [letter, button] of Object.entries(buttons)) {
    button.disabled = Boolean(over) || known(letter)
    button.className = known(letter) ? (state.word.includes(letter) ? 'hit' : 'miss') : ''
  }
}

function play(letter) {
  const before = state
  state = hangman.guess(state, letter)
  if (state === before) return
  const hit = state.word.includes(letter)
  const result = hangman.outcome(state)
  if (result === 'won') {
    wins += 1
    arcade.put('won', wins)
    arcade.say(t('win'), 'good')
  } else if (result === 'lost') {
    arcade.say(t('lose', { word: state.word }), 'bad')
  } else {
    arcade.say(t(hit ? 'good' : 'bad', { letter }), hit ? 'good' : 'bad')
  }
  paint()
  if (result) el('restart').focus()
}

function restart() {
  // No se repite la ciudad de la partida anterior.
  last = arcade.pick(hangman.CITIES.filter((city) => city !== last))
  state = hangman.create(last)
  arcade.say(t('ready'))
  paint()
}

el('restart').addEventListener('click', restart)
addEventListener('keydown', (event) => {
  const letter = event.key.toUpperCase()
  if (buttons[letter] && !event.ctrlKey && !event.metaKey && !event.altKey) play(letter)
})
restart()
