const { arcade, pairs } = globalThis

const t = arcade.setup({
  es: {
    title: 'Parejas', moves: 'Intentos', found: 'Parejas',
    help: 'Destapa dos cartas. Si tienen el mismo color, se retiran.',
    ready: 'Destapa una carta.', match: '¡Pareja!', fail: 'No coinciden.',
    win: '¡Completado en {n} intentos!', card: 'Carta {n}', open: 'Carta {n}: color {color}',
  },
  en: {
    title: 'Memory pairs', moves: 'Tries', found: 'Pairs',
    help: 'Flip two cards. If they share a colour, they are removed.',
    ready: 'Flip a card.', match: 'A pair!', fail: 'No match.',
    win: 'Solved in {n} tries!', card: 'Card {n}', open: 'Card {n}: colour {color}',
  },
})

const PAUSE = 800 // ms para ver las dos cartas

const el = (id) => document.getElementById(id)
let cards = []
let buttons = []
let first = null
let busy = false
let moves = 0
let found = 0
let timer = 0

function show(i, open) {
  const button = buttons[i]
  button.classList.toggle('open', open)
  button.innerHTML = open ? `<span>${cards[i]}</span>` : ''
  button.style.setProperty('--card', cards[i])
  button.setAttribute('aria-label', t(open ? 'open' : 'card', { n: i + 1, color: cards[i] }))
}

function flip(i) {
  if (busy || i === first || buttons[i].classList.contains('done')) return
  show(i, true)
  if (first === null) {
    first = i
    return
  }
  const other = first
  const match = pairs.isPair(cards, other, i)
  first = null
  busy = true
  moves += 1
  arcade.put('moves', moves)
  arcade.say(t(match ? 'match' : 'fail'), match ? 'good' : '')
  timer = setTimeout(() => {
    for (const card of [other, i]) {
      if (match) {
        buttons[card].classList.add('done')
        buttons[card].disabled = true
      } else show(card, false)
    }
    busy = false
    if (!match) return
    found += 1
    arcade.put('found', `${found}/${pairs.PAIRS}`)
    if (found === pairs.PAIRS) {
      arcade.say(t('win', { n: moves }), 'good')
      el('restart').focus()
    } else buttons.find((button) => !button.disabled)?.focus({ preventScroll: true })
  }, PAUSE)
}

function restart() {
  clearTimeout(timer)
  const colors = pairs.colors()
  cards = arcade.shuffle([...colors, ...colors])
  first = null
  busy = false
  moves = 0
  found = 0
  arcade.put('moves', 0)
  arcade.put('found', `0/${pairs.PAIRS}`)
  el('board').innerHTML = ''
  buttons = cards.map((_, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.addEventListener('click', () => flip(i))
    el('board').append(button)
    return button
  })
  cards.forEach((_, i) => show(i, false))
  arcade.say(t('ready'))
}

el('restart').addEventListener('click', restart)
restart()
