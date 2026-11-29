// La secuencia crece en cada nivel y hay que repetirla en orden.
;(function (root) {
  const PADS = ['red', 'yellow', 'green', 'blue']

  const extend = (sequence, random = Math.random) => [
    ...sequence,
    PADS[Math.floor(random() * PADS.length)],
  ]

  /** Resultado de la pulsación número `step`: 'wrong', 'next' o 'complete'. */
  function press(sequence, step, pad) {
    if (sequence[step] !== pad) return 'wrong'
    return step === sequence.length - 1 ? 'complete' : 'next'
  }

  root.simon = { PADS, extend, press }
})(globalThis)
