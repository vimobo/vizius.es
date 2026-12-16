// Qué sonido le toca a cada elemento de la página. Recibe una descripción simple (no el nodo del
// DOM) para poder probarlo sin navegador. `ui.js` es quien convierte un elemento en descripción.
//
// Se puede cambiar a mano en cualquier elemento con atributos:
//   data-sound="none"      lo deja en silencio
//   data-sound="<receta>"  usa esa receta al hacer clic (p. ej. "play", "open", "success")
//   data-hover="card"      suena al pasar por encima aunque no sea un botón ni un enlace

const NONE = Object.freeze({ hover: null, press: null, click: null, change: false })

const TEXT_INPUTS = new Set(['text', 'email', 'search', 'url', 'tel', 'password', 'number', 'date', 'time', 'datetime-local'])

/**
 * `d`: { tag, type, role, href, external, pressed, selected, expanded, open, disabled, sound, hover }
 * (los `pressed`, `selected` y `expanded` son true, false o undefined si no existen).
 * Devuelve { hover, press, click, change }: el nombre de la receta de cada momento, o null.
 * `change: true` indica que el sonido lo decide el cambio de valor (casillas, listas).
 */
export function classify(d) {
  if (d.sound === 'none' || d.disabled) return NONE

  const tag = d.tag
  const type = (d.type ?? '').toLowerCase()
  const isText = tag === 'textarea' || (tag === 'input' && (type === '' || TEXT_INPUTS.has(type)))
  const isRange = (tag === 'input' && type === 'range') || d.role === 'slider'
  const isCheck = (tag === 'input' && (type === 'checkbox' || type === 'radio')) || d.role === 'switch'
  const isSelect = tag === 'select'

  // Un contenedor marcado como tarjeta solo suena al pasar por encima.
  if (d.hover === 'card' && !d.sound && !isInteractive(d)) {
    return { hover: 'hoverCard', press: null, click: null, change: false }
  }

  // Lo que no es interactivo ni lo pide con data-sound o data-hover no suena.
  if (!d.sound && !isInteractive(d)) return NONE

  if (isText) return { hover: 'hover', press: null, click: null, change: false }
  if (isRange) return { hover: 'hover', press: 'press', click: null, change: false }
  if (isCheck || isSelect) return { hover: 'hover', press: 'press', click: null, change: true }

  let click = d.sound ?? null
  if (!click) {
    if (tag === 'a' && d.href) click = d.href.startsWith('#') ? 'select' : d.external ? 'external' : 'navigate'
    else if (d.expanded !== undefined) click = d.expanded ? 'close' : 'open'
    else if (tag === 'summary') click = d.open ? 'close' : 'open'
    else if (d.pressed !== undefined || d.selected !== undefined) click = 'select'
    else click = 'release'
  }
  return { hover: d.hover === 'card' ? 'hoverCard' : 'hover', press: 'press', click, change: false }
}

function isInteractive(d) {
  return Boolean(d.href) || ['button', 'input', 'select', 'textarea', 'summary'].includes(d.tag) || Boolean(d.role)
}

/** Selector CSS de lo que puede sonar. */
export const SELECTOR = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  '[role="button"]',
  '[role="slider"]',
  '[role="tab"]',
  '[role="switch"]',
  '[data-sound]',
  '[data-hover]',
].join(', ')

/** ¿Es una tecla que escribe algo? (para el sonido de teclear) */
export const isTyping = (key) => key.length === 1 || key === 'Backspace' || key === 'Delete'
