import { onBeforeUnmount, onMounted } from 'vue'
import { edgeFor } from '../engine/split.js'
import { split } from '../engine/stage.js'

/** Llama a `fn(split, anchoVentana, margen)` cada vez que se mueve la barra o cambia el tamaño. */
export function useSplitFrame(fn) {
  const run = () =>
    fn(split.state.value, window.innerWidth, edgeFor(window.innerWidth, window.innerHeight))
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
