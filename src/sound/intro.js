// La entrada con sonido, solo con ruido blanco: una cama continua que sigue la línea de tiempo del
// viaje (un soplo de aire que se abre y se cierra) y, encima, granos de polvo sueltos que pasan de
// un lado a otro; luego un golpe en cada aparición. Sin tocar la animación: solo la escucha.
// Si el sonido se desbloquea a mitad, se une por donde vaya. Si se salta la entrada, suena un
// barrido y la cama acelera con ella.
import { STEP_BAR, STEP_DONE, STEP_NAME, STEP_PANELS, timeline } from '../engine/intro.js'
import { intro, ticker } from '../engine/stage.js'
import { play, sound } from './engine.js'
import { bedAt } from './introScore.js'
import { noiseLoop } from './loops.js'

const STINGERS = {
  [STEP_NAME]: 'stinger1',
  [STEP_BAR]: 'stinger2',
  [STEP_PANELS]: 'stinger3',
  [STEP_DONE]: 'resolve',
}

export function attachIntroScore() {
  if (intro.done) return

  let air = null
  let grains = 0 // granos «debidos»: crece con el ritmo y cada uno que suena resta uno
  let lastTime = intro.time
  let skipped = false
  let previousStep = intro.step

  const stopSteps = intro.subscribe((step) => {
    if (step === previousStep) return // la llamada inmediata al suscribirse
    previousStep = step
    if (STINGERS[step]) play(STINGERS[step], { mix: 0.5 })
  })

  const release = () => {
    air?.stop(0.6)
    air = null
  }

  const stopTicker = ticker.add((dt) => {
    const time = intro.time
    const rate = (time - lastTime) / dt
    lastTime = time
    // Con «saltar», la entrada corre unas seis veces más deprisa.
    if (!skipped && rate > 3) {
      skipped = true
      play('whoosh')
    }

    if (intro.done) {
      release()
      stopSteps()
      stopTicker()
      return
    }
    if (sound.muted || !sound.running) return
    air ??= noiseLoop({ bus: 'intro', type: 'lowpass', q: 0.3 })
    if (!air) return

    const bed = bedAt(timeline(time))
    air.set(bed.air)

    // Granos de polvo al azar. Como mucho uno por fotograma: un tirón no hace una ráfaga.
    grains = Math.min(2, grains + bed.dust.rate * dt)
    if (grains >= 1) {
      grains -= 1
      play('dust', { velocity: bed.dust.level, pan: (Math.random() * 2 - 1) * 0.8 })
    }
  })
}
