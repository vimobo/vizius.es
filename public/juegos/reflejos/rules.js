// El cuadrado se enciende tras una espera al azar y solo un momento.
;(function (root) {
  const WINDOW = 600 // ms encendido: hay que pulsar dentro de ese tiempo

  /** Entre 2 y 6 segundos. */
  const delay = (random = Math.random) => 2000 + Math.floor(random() * 5) * 1000

  /** `lit` es cuándo se encendió (o `null`) y `now` cuándo se pulsó. */
  function judge(lit, now) {
    if (lit === null) return { result: 'early' }
    const ms = Math.round(now - lit)
    return { result: ms <= WINDOW ? 'hit' : 'late', ms }
  }

  root.reflex = { WINDOW, delay, judge }
})(globalThis)
