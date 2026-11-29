const { arcade, ticTacToe } = globalThis

const t = arcade.setup({
  es: {
    title: 'Tres en raya', draws: 'Empates', help: 'Dos jugadores por turnos. Empieza O.',
    turn: 'Turno de {mark}', wins: '¡Gana {mark}!', draw: 'Empate.',
    cell: 'Fila {row}, columna {column}: {mark}', empty: 'vacía',
  },
  en: {
    title: 'Tic-tac-toe', draws: 'Draws', help: 'Two players take turns. O goes first.',
    turn: '{mark} to play', wins: '{mark} wins!', draw: 'Draw.',
    cell: 'Row {row}, column {column}: {mark}', empty: 'empty',
  },
})

const ICONS = {
  O: ['0011100', '0100010', '1000001', '1000001', '1000001', '0100010', '0011100'],
  X: ['1000001', '0100010', '0010100', '0001000', '0010100', '0100010', '1000001'],
}

const el = (id) => document.getElementById(id)
const score = { O: 0, X: 0, draw: 0 }
let board
let mark
let over

const cells = Array.from({ length: 9 }, (_, i) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.addEventListener('click', () => play(i))
  el('board').append(button)
  return button
})

function label(i) {
  cells[i].setAttribute(
    'aria-label',
    t('cell', { row: Math.floor(i / 3) + 1, column: (i % 3) + 1, mark: board[i] || t('empty') }),
  )
}

function play(i) {
  if (over || board[i]) return
  board[i] = mark
  cells[i].innerHTML = arcade.icon(ICONS[mark])
  cells[i].dataset.mark = mark
  label(i)

  const line = ticTacToe.winningLine(board)
  if (line) {
    over = true
    line.forEach((cell) => cells[cell].classList.add('win'))
    score[mark] += 1
    arcade.put(`score-${mark}`, score[mark])
    arcade.say(t('wins', { mark }), 'good')
  } else if (ticTacToe.isDraw(board)) {
    over = true
    score.draw += 1
    arcade.put('score-draw', score.draw)
    arcade.say(t('draw'))
  } else {
    mark = mark === 'O' ? 'X' : 'O'
    arcade.say(t('turn', { mark }))
  }
  if (over) el('restart').focus()
}

function restart() {
  board = Array(9).fill('')
  mark = 'O'
  over = false
  cells.forEach((cell, i) => {
    cell.innerHTML = ''
    cell.className = ''
    delete cell.dataset.mark
    label(i)
  })
  arcade.say(t('turn', { mark }))
}

el('restart').addEventListener('click', restart)
restart()
