// Tablero de 16 × 16 para dibujar píxel a píxel.
const { arcade } = globalThis

const t = arcade.setup({
  es: {
    title: 'Pixel Paint', pixels: 'Píxeles', custom: 'Otro color', erase: 'Goma', clear: 'Vaciar',
    help: 'Pulsa o arrastra para pintar. Con teclado: flechas para moverte y Enter para pintar.',
    palette: 'Colores', board: 'Tablero de 16 por 16', cell: 'Fila {row}, columna {column}', swatch: 'Color {color}',
  },
  en: {
    title: 'Pixel Paint', pixels: 'Pixels', custom: 'Other colour', erase: 'Eraser', clear: 'Clear',
    help: 'Press or drag to paint. On a keyboard: arrows to move and Enter to paint.',
    palette: 'Colours', board: '16 by 16 board', cell: 'Row {row}, column {column}', swatch: 'Colour {color}',
  },
})

const SIZE = 16
const KEY = 'pixel-paint'
const PALETTE = ['#1d66f2', '#5c9dff', '#ffffff', '#ff4d5a', '#ffd23f', '#44e08a']

const el = (id) => document.getElementById(id)
const board = el('board')
const color = el('color')
const erase = el('erase')

// Dentro de la ventana de demos no hay almacenamiento: el dibujo se guarda solo si se puede.
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(saved) && saved.length === SIZE * SIZE) return saved
  } catch {
    // Sin datos guardados: tablero vacío.
  }
  return new Array(SIZE * SIZE).fill('')
}

let pixels = load()
let focused = 0

const cells = pixels.map((_, i) => {
  const cell = document.createElement('button')
  cell.type = 'button'
  cell.dataset.index = i
  cell.tabIndex = i === 0 ? 0 : -1 // solo una casilla en el recorrido del tabulador
  cell.setAttribute('aria-label', t('cell', { row: Math.floor(i / SIZE) + 1, column: (i % SIZE) + 1 }))
  board.append(cell)
  return cell
})

function render() {
  cells.forEach((cell, i) => (cell.style.background = pixels[i]))
  arcade.put('count', pixels.filter(Boolean).length)
  try {
    localStorage.setItem(KEY, JSON.stringify(pixels))
  } catch {
    // El almacenamiento es opcional.
  }
}

function paint(target) {
  const index = target?.dataset?.index
  if (index === undefined) return
  const next = erase.getAttribute('aria-pressed') === 'true' ? '' : color.value
  if (pixels[index] === next) return
  pixels[index] = next
  render()
}

function choose(value) {
  color.value = value
  erase.setAttribute('aria-pressed', 'false')
  for (const button of el('palette').children) {
    button.setAttribute('aria-pressed', String(button.dataset.color === value))
  }
}

for (const value of PALETTE) {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.color = value
  button.style.setProperty('--swatch', value)
  button.setAttribute('aria-label', t('swatch', { color: value }))
  button.addEventListener('click', () => choose(value))
  el('palette').append(button)
}
el('palette').setAttribute('aria-label', t('palette'))
board.setAttribute('aria-label', t('board'))

board.addEventListener('pointerdown', (event) => {
  event.target.releasePointerCapture?.(event.pointerId) // para pintar al arrastrar con el dedo
  paint(event.target)
})
board.addEventListener('pointermove', (event) => {
  if (event.buttons) paint(document.elementFromPoint(event.clientX, event.clientY))
})
board.addEventListener('click', (event) => paint(event.target))
board.addEventListener('keydown', (event) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIZE, ArrowDown: SIZE }[event.key]
  const next = focused + step
  if (!step) return
  event.preventDefault()
  if (next < 0 || next >= cells.length) return
  cells[next].focus()
})
board.addEventListener('focusin', (event) => {
  cells[focused].tabIndex = -1
  focused = Number(event.target.dataset.index)
  cells[focused].tabIndex = 0
})

color.addEventListener('input', () => choose(color.value))
erase.addEventListener('click', () => {
  erase.setAttribute('aria-pressed', String(erase.getAttribute('aria-pressed') !== 'true'))
})
el('clear').addEventListener('click', () => {
  pixels = pixels.map(() => '')
  render()
})

choose(PALETTE[0])
render()
