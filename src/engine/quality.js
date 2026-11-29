// Ajusta la calidad según los fps medidos.
export const LEVELS = [
  { particles: 1, pixelRatio: 1.75 },
  { particles: 0.75, pixelRatio: 1.5 },
  { particles: 0.55, pixelRatio: 1.25 },
  { particles: 0.4, pixelRatio: 1 },
  { particles: 0.28, pixelRatio: 0.8 },
]

const WINDOW = 1.5
const LOW_FPS = 48
const HIGH_FPS = 57
const MAX_UPGRADES = 2
const MIN_GAIN = 1.12 // mejora mínima que justifica seguir bajando

export function createQuality(onChange) {
  let level = 0
  let fps = 0
  let frames = 0
  let elapsed = 0
  let warmup = 2
  let goodWindows = 0
  let upgrades = 0
  let lowFps = LOW_FPS
  let drops = 0
  let badWindows = 0
  let startLevel = 0
  let startFps = 0

  function moveTo(next) {
    level = next
    warmup = 0.5
    goodWindows = 0
    onChange(LEVELS[level])
  }

  return {
    get level() {
      return level
    },
    get current() {
      return LEVELS[level]
    },
    get fps() {
      return fps
    },
    sample(dt) {
      if (dt <= 0 || dt > 0.25) return // pestaña oculta o parón puntual
      frames += 1
      elapsed += dt
      if (elapsed < WINDOW) return

      fps = frames / elapsed
      frames = 0
      const measured = elapsed
      elapsed = 0
      if (warmup > 0) {
        warmup -= measured
        return
      }

      if (fps > HIGH_FPS) lowFps = LOW_FPS

      if (fps < lowFps) {
        goodWindows = 0
        // Un parón aislado no cuenta: hacen falta dos mediciones malas seguidas.
        badWindows += 1
        if (badWindows < 2) return
        badWindows = 0
        if (drops >= 2 && fps < startFps * MIN_GAIN) {
          // Bajar no ha servido: el navegador limita los fps (ahorro de batería,
          // panel oculto…). Se recupera la calidad y se acepta ese ritmo.
          lowFps = startFps * 0.8
          drops = 0
          moveTo(startLevel)
        } else if (level < LEVELS.length - 1) {
          if (drops === 0) {
            startLevel = level
            startFps = fps
          }
          drops += 1
          moveTo(level + 1)
        }
        return
      }

      drops = 0
      badWindows = 0
      if (fps > HIGH_FPS && level > 0 && upgrades < MAX_UPGRADES) {
        goodWindows += 1
        if (goodWindows >= 4) {
          upgrades += 1
          moveTo(level - 1)
        }
      } else {
        goodWindows = 0
      }
    },
  }
}
