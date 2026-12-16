// Capas que suenan de forma continua y cuyos valores cambian en cada frame (la cama de la entrada
// y el siseo de la barra). Cada una es una sola fuente: nada se crea al moverlas.
import { getAudio } from './engine.js'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function control(ctx, gain, sources, apply) {
  let stopped = false
  return {
    /** Valores nuevos; el cambio se suaviza durante `smooth` segundos. */
    set(values, smooth = 0.06) {
      if (stopped) return
      apply(values, ctx.currentTime, smooth)
    },
    /** Apaga con un fundido y libera los nodos. */
    stop(fade = 0.4) {
      if (stopped) return
      stopped = true
      const now = ctx.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0, now, fade / 4)
      for (const source of sources) source.stop(now + fade + 0.1)
      sources[0].onended = () => gain.disconnect()
    },
  }
}

/** Ruido filtrado continuo. `set({ gain, freq })`. */
export function noiseLoop({ bus = 'ui', type = 'bandpass', q = 0.8 } = {}) {
  const audio = getAudio()
  if (!audio) return null
  const { ctx, io } = audio
  const source = ctx.createBufferSource()
  source.buffer = io.noise
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.Q.value = q
  filter.frequency.value = 800
  const gain = ctx.createGain()
  gain.gain.value = 0
  source.connect(filter)
  filter.connect(gain)
  gain.connect(io.bus(bus))
  source.start(0, Math.random() * (io.noise.duration - 0.2))
  return control(ctx, gain, [source], ({ gain: g, freq }, now, smooth) => {
    if (g !== undefined) gain.gain.setTargetAtTime(clamp(g, 0, 0.5), now, smooth)
    if (freq !== undefined) filter.frequency.setTargetAtTime(clamp(freq, 40, 16000), now, smooth)
  })
}

/** Un oscilador continuo, con paso bajo opcional. `set({ gain, freq, detune })`. */
export function toneLoop({ bus = 'ui', wave = 'sine', lowpass = 0 } = {}) {
  const audio = getAudio()
  if (!audio) return null
  const { ctx, io } = audio
  const osc = ctx.createOscillator()
  osc.type = wave
  osc.frequency.value = 110
  const gain = ctx.createGain()
  gain.gain.value = 0
  let head = osc
  if (lowpass) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = lowpass
    filter.Q.value = 0.7
    head.connect(filter)
    head = filter
  }
  head.connect(gain)
  gain.connect(io.bus(bus))
  osc.start()
  return control(ctx, gain, [osc], ({ gain: g, freq, detune }, now, smooth) => {
    if (g !== undefined) gain.gain.setTargetAtTime(clamp(g, 0, 0.5), now, smooth)
    if (freq !== undefined) osc.frequency.setTargetAtTime(clamp(freq, 20, 12000), now, smooth)
    if (detune !== undefined) osc.detune.setTargetAtTime(detune, now, smooth)
  })
}
