import { onBeforeUnmount, onMounted } from 'vue'
import { split } from '../engine/stage.js'

/** Llama a `fn(split, anchoVentana)` cada vez que se mueve la barra o cambia el tamaño. */
export function useSplitFrame(fn) {
  const run = () => fn(split.state.value, window.innerWidth)
  let unsubscribe

  onMounted(() => {
    unsubscribe = split.subscribe(run)
    window.addEventListener('resize', run)
  })

  onBeforeUnmount(() => {
    unsubscribe?.()
    window.removeEventListener('resize', run)
  })
}
