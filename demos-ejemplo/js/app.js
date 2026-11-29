const SIZE = 16
const KEY = 'ejemplo-pixeles'

const board = document.getElementById('board')
const color = document.getElementById('color')
const erase = document.getElementById('erase')
const count = document.getElementById('count')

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

const cells = pixels.map((_, i) => {
  const cell = document.createElement('button')
  cell.type = 'button'
  cell.dataset.index = i
  cell.setAttribute('aria-label', `Fila ${Math.floor(i / SIZE) + 1}, columna ${(i % SIZE) + 1}`)
  board.append(cell)
  return cell
})

function render() {
  cells.forEach((cell, i) => (cell.style.background = pixels[i]))
  count.textContent = `${pixels.filter(Boolean).length} píxeles`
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

board.addEventListener('pointerdown', (event) => {
  board.releasePointerCapture?.(event.pointerId)
  paint(event.target)
})
board.addEventListener('pointermove', (event) => {
  if (event.buttons) paint(document.elementFromPoint(event.clientX, event.clientY))
})
board.addEventListener('click', (event) => paint(event.target))

erase.addEventListener('click', () => {
  erase.setAttribute('aria-pressed', String(erase.getAttribute('aria-pressed') !== 'true'))
})
document.getElementById('clear').addEventListener('click', () => {
  pixels = pixels.map(() => '')
  render()
})

render()
