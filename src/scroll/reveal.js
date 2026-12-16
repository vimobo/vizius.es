// Apariciones ligadas al scroll: avanzan al bajar y retroceden al subir.
// Solo animan `transform` y `opacity`.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reducedMotion } from '../engine/stage.js'
import { settle } from '../sound/index.js'

gsap.registerPlugin(ScrollTrigger)

// En programación todo avanza a saltos.
const VARIANTS = {
  rise: { from: { y: 38, opacity: 0 }, ease: 'steps(7)' },
  block: { from: { x: -46, opacity: 0 }, ease: 'steps(8)' },
  line: { from: { scaleX: 0.2, transformOrigin: '0 50%', opacity: 0 }, ease: 'steps(10)' },
}

export { gsap, ScrollTrigger }

export const scrollerOf = (element) => element.closest('[data-scroller]')

/**
 * ScrollTrigger apunta cada zona de scroll en una lista interna y nunca la borra, así que
 * retenía la vista entera después de salir de ella. La lista guarda el elemento seguido de
 * sus funciones de scroll; no hay una forma pública de quitarlos.
 */
export function forgetScroller(element) {
  const list = ScrollTrigger.core?._scrollers
  const at = list?.indexOf(element) ?? -1
  if (at < 0) return
  let size = 1
  while (size < 3 && at + size < list.length) {
    if (list[at + size] && list[at + size].target !== element) break
    size += 1
  }
  list.splice(at, size)
}

/**
 * Tramo de pantalla en el que se completa una animación. Solo se limita el final: así lo
 * último de la página no queda a medias y lo que sube a la primera pantalla (al filtrar)
 * cuenta como ya pasado. Limitar también el principio lo dejaría invisible.
 */
export function scrubbed(trigger, start = 96, end = 72) {
  return {
    trigger,
    scroller: scrollerOf(trigger),
    start: `top ${start}%`,
    end: `clamp(top ${end}%)`,
    scrub: 0.3,
  }
}

/** ¿Se ve ya sin haber desplazado nada? */
function onFirstScreen(element) {
  const scroller = scrollerOf(element)
  if (!scroller) return true
  const top =
    element.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
  return top < scroller.clientHeight * 0.9
}

const running = new WeakMap()

/** Directiva `v-reveal="'block'"`. */
export const vReveal = {
  mounted(element, binding) {
    if (reducedMotion) return
    const { from, ease } = VARIANTS[binding.value] ?? VARIANTS.rise
    const to = { x: 0, y: 0, scaleX: 1, opacity: 1, ease }
    running.set(
      element,
      gsap.fromTo(
        element,
        from,
        // En la primera pantalla no hay recorrido que seguir: se quedaría invisible.
        onFirstScreen(element)
          ? { ...to, duration: 0.6, delay: 0.15 }
          : { ...to, scrollTrigger: scrubbed(element), onComplete: settle },
      ),
    )
  },
  unmounted(element) {
    const tween = running.get(element)
    tween?.scrollTrigger?.kill()
    tween?.kill()
  },
}
