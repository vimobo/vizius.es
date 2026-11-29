import { onBeforeUnmount, ref } from 'vue'
import { intro } from '../engine/stage.js'

/** Paso actual de la entrada (0 viaje, 1 nombre, 2 barra, 3 textos, 4 terminada). */
export function useIntro() {
  const step = ref(intro.step)
  const unsubscribe = intro.subscribe((value) => (step.value = value))
  onBeforeUnmount(unsubscribe)
  return step
}
