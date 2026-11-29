// Cálculos sobre audio ya decodificado (muestras entre -32768 y 32767).

/** Segundo en el que empieza el tramo de `seconds` con más energía. */
export function loudestStart(samples, rate, seconds) {
  const total = Math.floor(samples.length / rate)
  if (total <= seconds) return 0
  const energy = []
  for (let s = 0; s < total; s++) {
    let sum = 0
    for (let i = s * rate; i < (s + 1) * rate; i++) sum += samples[i] * samples[i]
    energy.push(Math.sqrt(sum / rate))
  }
  let window = energy.slice(0, seconds).reduce((a, b) => a + b, 0)
  let best = window
  let start = 0
  for (let s = 1; s + seconds <= total; s++) {
    window += energy[s + seconds - 1] - energy[s - 1]
    if (window > best) {
      best = window
      start = s
    }
  }
  // Se empieza unos segundos antes para que se oiga cómo entra.
  return Math.max(0, start - 4)
}

/** `count` picos entre 0 y 1 para dibujar la forma de onda. */
export function waveform(samples, count = 96) {
  const size = Math.max(1, Math.floor(samples.length / count))
  const peaks = []
  for (let b = 0; b < count; b++) {
    let sum = 0
    let n = 0
    for (let i = b * size; i < Math.min(samples.length, (b + 1) * size); i++) {
      sum += samples[i] * samples[i]
      n += 1
    }
    peaks.push(n ? Math.sqrt(sum / n) : 0)
  }
  const max = Math.max(...peaks, 1)
  return peaks.map((p) => Number((p / max).toFixed(3)))
}
