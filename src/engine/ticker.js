// Un único requestAnimationFrame para toda la web.
export function createTicker() {
  const subscribers = new Set()
  let frameId = 0
  let last = 0

  function loop(now) {
    frameId = requestAnimationFrame(loop)
    const raw = last ? (now - last) / 1000 : 1 / 60
    last = now
    const dt = Math.min(raw, 1 / 20)
    for (const fn of subscribers) fn(dt, raw)
  }

  // Al volver a la pestaña no queremos un salto de tiempo enorme.
  document.addEventListener('visibilitychange', () => {
    last = 0
  })

  return {
    add(fn) {
      subscribers.add(fn)
      if (!frameId) frameId = requestAnimationFrame(loop)
      return () => {
        subscribers.delete(fn)
        if (!subscribers.size) {
          cancelAnimationFrame(frameId)
          frameId = 0
          last = 0
        }
      }
    },
  }
}
