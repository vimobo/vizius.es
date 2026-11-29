import { onBeforeUnmount, onMounted } from 'vue'

/** Llama a `onEnter` cuando el elemento cruza la franja central de su zona de scroll. */
export function useCenterWatch(element, onEnter) {
  let observer

  onMounted(() => {
    observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && onEnter(),
      { root: element.value.closest('[data-scroller]'), rootMargin: '-48% 0px -48% 0px' },
    )
    observer.observe(element.value)
  })

  onBeforeUnmount(() => observer?.disconnect())
}
