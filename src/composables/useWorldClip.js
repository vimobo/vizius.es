import { clipFor } from '../engine/split.js'
import { split } from '../engine/stage.js'
import { useSplitFrame } from './useSplitFrame.js'

const clip = (element, value, width) => {
  element.style.clipPath = clipFor(element.dataset.clip, value, width)
}

/**
 * Recorta por la barra todo lo marcado con `data-clip="code"` o `data-clip="music"`.
 * Se hace desde fuera de las vistas para que sigan recortadas mientras se desvanecen,
 * que es justo cuando la barra las está barriendo.
 *
 * Devuelve la función que recorta una vista antes de que entre en pantalla.
 */
export function useWorldClip() {
  useSplitFrame((value, width) => {
    for (const element of document.querySelectorAll('[data-clip]')) clip(element, value, width)
  })

  return (view) => {
    const marked = [...view.querySelectorAll('[data-clip]')]
    if (view.dataset.clip) marked.push(view)
    for (const element of marked) clip(element, split.state.value, window.innerWidth)
  }
}
