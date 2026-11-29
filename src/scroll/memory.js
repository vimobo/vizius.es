// Recuerda por dónde iba una página para volver al mismo punto (una sola vez).
let pending = null

export function rememberScroll(page, top) {
  pending = { page, top }
}

/** La altura guardada para esa página, o 0. */
export function recallScroll(page) {
  if (pending?.page !== page) return 0
  const { top } = pending
  pending = null
  return top
}
