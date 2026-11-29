// Parejas de colores al azar, siempre distintos entre sí.
;(function (root) {
  const PAIRS = 6

  const hex = (color) => `#${color.map((v) => v.toString(16).padStart(2, '0')).join('')}`
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) >= 90

  /** Colores con canales de 0 a 255 en pasos de 5, como en el juego original. */
  function colors(count = PAIRS, random = Math.random) {
    const channel = () => Math.floor(random() * 52) * 5
    const list = []
    while (list.length < count) {
      const color = [channel(), channel(), channel()]
      if (list.every((other) => apart(color, other))) list.push(color)
    }
    return list.map(hex)
  }

  /** Dos cartas forman pareja si son distintas y comparten color. */
  const isPair = (cards, a, b) => a !== b && cards[a] === cards[b]

  root.pairs = { PAIRS, colors, isPair }
})(globalThis)
