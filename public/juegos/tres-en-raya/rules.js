// Tablero de nueve casillas, de izquierda a derecha y de arriba abajo.
;(function (root) {
  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ]

  /** La línea completada, o `null`. */
  const winningLine = (board) =>
    LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[b] === board[c]) ?? null

  const isDraw = (board) => board.every(Boolean) && !winningLine(board)

  root.ticTacToe = { LINES, winningLine, isDraw }
})(globalThis)
