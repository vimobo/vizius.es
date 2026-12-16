// Sonido de toda la interfaz con un único conjunto de escuchadores en `document`: pasar por
// encima, pulsar, soltar, teclear, deslizar, enfocar con el teclado y desplazarse. Cualquier
// botón, enlace o campo, también los que se añadan después, suena sin tocar su componente.
// Para cambiar uno: `data-sound` / `data-hover` (ver classify.js).
import { barX, edgeFor } from '../engine/split.js'
import { pointer, split } from '../engine/stage.js'
import { classify, isTyping, SELECTOR } from './classify.js'
import { play, unlock } from './engine.js'
import { mixAtX, mixFromSplit, panAtX } from './mix.js'
import { createScrollTracker } from './scroll.js'
import { createLadder } from './scale.js'

const LADDER_BASE = 5 // el hover recorre los grados 5 a 14
const ladder = createLadder({ length: 10, window: 0.65 })
const trackers = new WeakMap()
const TEXT_TYPES = /^(text|email|search|url|tel|password|number|date|time|datetime-local)?$/

let hovered = null
let lastMove = 0
let lastScroll = 0

const now = () => performance.now() / 1000

/** ¿Está el puntero sobre un botón, enlace o campo? (ahí ya suena su propio hover). */
export const overInteractive = () => hovered !== null

/** ¿Se desplazó el visitante hace un momento? Distingue lo que él mueve de lo que cambia solo. */
export const scrolledRecently = (seconds = 0.25) => now() - lastScroll < seconds
const flag = (el, name) => {
  const value = el.getAttribute(name)
  return value === null ? undefined : value === 'true'
}

/** Lo que `classify` necesita saber de un elemento. */
export function describe(el) {
  return {
    tag: el.localName,
    type: el.getAttribute('type') ?? undefined,
    role: el.getAttribute('role') ?? undefined,
    href: el.localName === 'a' ? el.getAttribute('href') : undefined,
    external: el.localName === 'a' && el.origin !== undefined && el.origin !== location.origin,
    pressed: flag(el, 'aria-pressed'),
    selected: flag(el, 'aria-selected'),
    expanded: flag(el, 'aria-expanded'),
    open: el.localName === 'summary' ? el.parentElement?.open : undefined,
    disabled: Boolean(el.disabled) || el.getAttribute('aria-disabled') === 'true',
    sound: el.dataset?.sound,
    hover: el.dataset?.hover,
  }
}

const interactive = (target) => target?.closest?.(SELECTOR) ?? null

const isTextField = (el) =>
  el?.localName === 'textarea' || (el?.localName === 'input' && TEXT_TYPES.test(el.getAttribute('type') ?? ''))

/** Mezcla y estéreo según dónde ocurre: izquierda de la barra = programación. */
function placeAt(x) {
  const width = window.innerWidth
  const bar = barX(split.state.value, width, edgeFor(width, window.innerHeight))
  return { mix: mixAtX(x, bar, (Math.random() - 0.5) * 0.2), pan: panAtX(x, width) }
}

/** Con el teclado no hay coordenadas: se usa el centro del elemento. */
function around(event, el) {
  if (event.clientX || event.clientY) return placeAt(event.clientX)
  const box = el.getBoundingClientRect()
  return placeAt(box.left + box.width / 2)
}

function onOver(event) {
  if (event.pointerType === 'touch' || event.buttons) return
  const el = interactive(event.target)
  if (el === hovered) return
  hovered = el
  if (!el) return
  // Al desplazar, el contenido pasa bajo un puntero quieto: no son «hovers» del visitante.
  const t = now()
  if (t - lastScroll < 0.15 && t - lastMove > 0.15) return
  const kind = classify(describe(el)).hover
  if (!kind) return
  const degree = LADDER_BASE + ladder.next(t)
  play(kind, {
    ...around(event, el),
    degree: kind === 'hoverCard' ? degree - 4 : degree,
    velocity: 0.4 + Math.random() * 0.6,
  })
}

function onDown(event) {
  unlock()
  if (event.button > 0) return
  const el = interactive(event.target)
  if (!el) return
  const { press } = classify(describe(el))
  if (press) play(press, around(event, el))
}

function onKey(event) {
  unlock()
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
  const el = event.target
  if ((event.key === 'Enter' || event.key === ' ') && !isTextField(el)) {
    const target = interactive(el)
    const { press } = target ? classify(describe(target)) : {}
    if (press) play(press, around(event, target))
  } else if (isTyping(event.key) && isTextField(el)) {
    play('key', {
      ...around(event, el),
      degree: event.key === 'Backspace' || event.key === 'Delete' ? 3 : 3 + Math.floor(Math.random() * 7),
      velocity: 0.3 + Math.random() * 0.7,
    })
  }
}

function onClick(event) {
  unlock()
  const el = interactive(event.target)
  if (!el) return
  const { click } = classify(describe(el))
  if (!click) return
  play(click, {
    ...around(event, el),
    degree: click === 'select' ? LADDER_BASE + ladder.next(now()) : undefined,
  })
}

function onChange(event) {
  const el = event.target
  if (!el?.localName) return
  const { change } = classify(describe(el))
  if (!change) return
  const kind = el.localName === 'select' ? 'select' : el.checked ? 'toggleOn' : 'toggleOff'
  play(kind, around(event, el))
}

function onInput(event) {
  const el = event.target
  if (el?.localName !== 'input' || el.type !== 'range') return
  const min = el.min === '' ? 0 : Number(el.min)
  const max = el.max === '' ? 100 : Number(el.max)
  const fraction = max > min ? (Number(el.value) - min) / (max - min) : 0
  play('slider', { ...around(event, el), degree: 3 + Math.round(fraction * 10) })
}

function onFocus(event) {
  const el = interactive(event.target)
  if (!el || !el.matches(':focus-visible')) return
  if (!classify(describe(el)).hover) return
  play('hover', { ...around(event, el), degree: LADDER_BASE + ladder.next(now()) })
}

function onScroll(event) {
  const el = event.target
  if (!(el instanceof HTMLElement) || !el.hasAttribute('data-scroller')) return
  const t = now()
  lastScroll = t
  let tracker = trackers.get(el)
  if (!tracker) {
    tracker = createScrollTracker({ pitch: pointer.fine ? 84 : 130 })
    trackers.set(el, tracker)
  }
  for (const item of tracker.update(el.scrollTop, t)) {
    play(item.type, {
      mix: mixFromSplit(split.state.value),
      degree: item.degree,
      velocity: item.velocity,
      pan: (Math.random() - 0.5) * 0.3,
    })
  }
}

let installed = false

export function installUi() {
  if (installed) return
  installed = true
  const options = { capture: true, passive: true }
  document.addEventListener('pointerover', onOver, options)
  document.addEventListener('pointerdown', onDown, options)
  document.addEventListener('pointerup', unlock, options)
  document.addEventListener('touchend', unlock, options)
  document.addEventListener('keydown', onKey, options)
  document.addEventListener('click', onClick, options)
  document.addEventListener('change', onChange, options)
  document.addEventListener('input', onInput, options)
  document.addEventListener('focusin', onFocus, options)
  document.addEventListener('scroll', onScroll, options)
  document.addEventListener('pointermove', () => (lastMove = now()), options)
}
