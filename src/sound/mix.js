// De qué mundo suena cada cosa. `mix` va de 0 (música) a 1 (programación). Sin DOM.

const clamp = (v) => Math.min(1, Math.max(0, v))

/**
 * Un punto a la izquierda de la barra es de programación y a la derecha, de música. En las
 * páginas con la barra anclada, todo cae del mismo lado. Un poco de variación evita que
 * siempre sea exactamente igual.
 */
export function mixAtX(x, barPx, jitter = 0) {
  return clamp((x < barPx ? 0.9 : 0.1) + jitter)
}

/** Sin un punto concreto (teclado, scroll): lo decide dónde está la barra. */
export const mixFromSplit = (value) => clamp(value < 0.5 ? 0.1 : value > 0.5 ? 0.9 : 0.5)

/** Posición horizontal de un evento, entre -1 (izquierda) y 1 (derecha), algo atenuada. */
export const panAtX = (x, width, amount = 0.7) =>
  width > 0 ? Math.max(-1, Math.min(1, (x / width) * 2 - 1)) * amount : 0

/** El mundo que corresponde a una ruta. */
export const worldOf = (name) => (name === 'code' ? 'code' : name === 'music' ? 'music' : 'home')
