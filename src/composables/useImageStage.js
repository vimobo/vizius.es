import { onBeforeUnmount, onMounted, watch } from 'vue'
import { picture } from '../engine/stage.js'

/**
 * Pone `image` como fondo, encajada en el elemento `frame`.
 * El diseño (CSS) decide dónde va; el motor solo recibe el rectángulo.
 */
export function useImageStage(frame, image) {
  const owner = Symbol('imagen')
  let observer

  function place() {
    const box = frame.value.getBoundingClientRect()
    picture.place(owner, {
      x: box.left / window.innerWidth,
      y: 1 - box.bottom / window.innerHeight, // el motor mide desde abajo
      w: box.width / window.innerWidth,
      h: box.height / window.innerHeight,
    })
  }

  onMounted(() => {
    picture.show(owner, image.value)
    place()
    observer = new ResizeObserver(place)
    observer.observe(frame.value)
    window.addEventListener('resize', place)
  })

  watch(image, (next) => picture.show(owner, next))

  onBeforeUnmount(() => {
    observer?.disconnect()
    window.removeEventListener('resize', place)
    picture.release(owner)
  })
}
