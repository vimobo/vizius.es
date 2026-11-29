// Tres colores representativos de una imagen: oscuro, protagonista y claro.

const luminance = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b
const saturation = (c) => Math.max(...c) - Math.min(...c)
const distance = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/** `rgb` son bytes seguidos (r, g, b, r, g, b…). Resultado determinista (k-medias). */
export function extractPalette(rgb, k = 5) {
  const pixels = []
  for (let i = 0; i + 2 < rgb.length; i += 3) pixels.push([rgb[i], rgb[i + 1], rgb[i + 2]])

  const sorted = [...pixels].sort((a, b) => luminance(a) - luminance(b))
  let centers = Array.from({ length: k }, (_, i) => sorted[Math.floor(((i + 0.5) / k) * sorted.length)])

  for (let round = 0; round < 12; round++) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (const pixel of pixels) {
      let best = 0
      for (let i = 1; i < k; i++) {
        if (distance(pixel, centers[i]) < distance(pixel, centers[best])) best = i
      }
      sums[best][0] += pixel[0]
      sums[best][1] += pixel[1]
      sums[best][2] += pixel[2]
      sums[best][3] += 1
    }
    centers = sums.map(([r, g, b, n], i) => (n ? [r / n, g / n, b / n] : centers[i]))
  }

  const byLight = [...centers].sort((a, b) => luminance(a) - luminance(b))
  const dark = byLight[0]
  const light = byLight[k - 1]
  const middle = byLight.slice(1, -1).sort((a, b) => saturation(b) - saturation(a))[0]
  return [dark, middle, light].map(toHex)
}
