import { clipFor, edgeFor } from '../engine/split.js'
import { split } from '../engine/stage.js'
import { useSplitFrame } from './useSplitFrame.js'

const clip = (element, value, width, edge) => {
  element.style.clipPath = clipFor(element.dataset.clip, value, width, edge)
}

/**
 * Recorta por la barra todo lo marcado con `data-clip="code"` o `data-clip="music"`.
 * Se hace desde fuera de las vistas para que sigan recortadas mientras se desvanecen,
 * que es justo cuando la barra las está barriendo.
 *
 * Devuelve la función que recorta una vista antes de que entre en pantalla.
 */
export function useWorldClip() {
  useSplitFrame((value, width, edge) => {
    for (const element of document.querySelectorAll('[data-clip]')) {
      clip(element, value, width, edge)
    }
  })

  return (view) => {
    const marked = [...view.querySelectorAll('[data-clip]')]
    if (view.dataset.clip) marked.push(view)
    const edge = edgeFor(window.innerWidth, window.innerHeight)
    for (const element of marked) clip(element, split.state.value, window.innerWidth, edge)
  }
}
