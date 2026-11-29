import Lenis from 'lenis'
import { nextTick, onBeforeUnmount, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { reducedMotion, ticker } from '../engine/stage.js'
import { locale } from '../i18n/index.js'
import { recallScroll } from './memory.js'
import { forgetScroller, ScrollTrigger } from './reveal.js'

/** Scroll suave dentro de `wrapper`, sincronizado con las animaciones. */
export function useSmoothScroll(wrapper, content) {
  const page = useRoute().name
  let lenis = null
  let stop = null
  let observer = null
  let timer = 0
  let area = null // el ref ya está vacío cuando la vista termina de desmontarse

  // Si cambia el alto (filtros, idioma, imágenes) hay que recalcular los tramos.
  const refresh = () => {
    clearTimeout(timer)
    timer = setTimeout(() => ScrollTrigger.refresh(), 120)
  }

  onMounted(() => {
    area = wrapper.value
    wrapper.value.scrollTop = recallScroll(page) // al volver de la pantalla completa
    if (!reducedMotion) {
      lenis = new Lenis({ wrapper: wrapper.value, content: content.value, lerp: 0.11 })
      lenis.on('scroll', ScrollTrigger.update)
      stop = ticker.add(() => lenis.raf(performance.now()))
    }
    observer = new ResizeObserver(refresh)
    observer.observe(content.value)
    wrapper.value.focus({ preventScroll: true }) // permite desplazarse con el teclado
  })

  watch(locale, async () => {
    await nextTick()
    refresh()
  })

  onBeforeUnmount(() => {
    clearTimeout(timer)
    observer?.disconnect()
    stop?.()
    lenis?.destroy()
  })
  // Después de que las secciones hayan retirado sus animaciones.
  onUnmounted(() => forgetScroller(area))

  return {
    scrollTo(element) {
      if (lenis) lenis.scrollTo(element, { offset: -64 })
      else element.scrollIntoView()
    },
  }
}
