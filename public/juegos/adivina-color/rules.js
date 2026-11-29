// Una ronda: seis colores distintos y cuál hay que encontrar.
;(function (root) {
  const COUNT = 6

  const format = ([r, g, b]) => `rgb(${r}, ${g}, ${b})`

  /** Dos colores se distinguen a simple vista si sus canales se separan lo suficiente. */
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) >= 60

  function round(random = Math.random) {
    const channel = () => Math.floor(random() * 256)
    const colors = []
    while (colors.length < COUNT) {
      const color = [channel(), channel(), channel()]
      if (colors.every((other) => apart(color, other))) colors.push(color)
    }
    return { colors: colors.map(format), answer: Math.floor(random() * COUNT) }
  }

  root.colorGuess = { COUNT, format, apart, round }
})(globalThis)
