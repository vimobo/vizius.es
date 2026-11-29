// Portadas dibujadas: el nombre en píxeles entre líneas de «código». Las usan los proyectos con
// el campo `art` en projects.json. Se dibujan sobre una rejilla de 640 × 400 ampliada, así que
// cada bloque sale con los bordes limpios.
import { savePixels } from './prepare-image.mjs'
import { PIXEL_FONT } from './pixel-font.js'

const WIDTH = 640
const HEIGHT = 400
const SCALE = 3 // 1920 × 1200

const COLORS = { PHP: '#6f9dff', JavaScript: '#cfe0ff', Java: '#3f7dff', HTML: '#9cc4ff' }
const hex = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16))
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// El mismo proyecto dibuja siempre las mismas líneas.
function seeded(text) {
  let state = [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822507) ^ Math.imul(state ^ (state >>> 13), 3266489909)
    return ((state >>> 0) % 10000) / 10000
  }
}

export function drawArt(target, project) {
  const random = seeded(project.slug)
  const accent = hex(COLORS[project.stack[0]] ?? '#5c9dff')
  const dark = mix(hex('#05070f'), accent, 0.08)
  const rects = [[0, 0, WIDTH, 34, mix(dark, accent, 0.14)]]
  for (let i = 0; i < 3; i++) rects.push([14 + i * 22, 11, 12, 12, mix(accent, hex('#ffffff'), i * 0.3)])

  // Líneas de «código» arriba y abajo del nombre.
  for (const base of [56, 306]) {
    for (let row = 0; row < 4; row++) {
      let x = 36 + Math.floor(random() * 4) * 24
      while (x < WIDTH - 90) {
        const w = 24 + Math.floor(random() * 76)
        if (random() > 0.25) rects.push([x, base + row * 21, w, 8, mix(dark, accent, 0.22 + random() * 0.4)])
        x += w + 12
        if (random() > 0.72) break
      }
    }
  }

  // Nombre en una fuente de 5 × 7 píxeles, ajustado al ancho.
  const words = project.art.toUpperCase().split(' ')
  const lines = words.join(' ').length > 11 ? [words.slice(0, -1).join(' '), words.at(-1)] : [words.join(' ')]
  const unit = Math.floor(Math.min(14, 560 / Math.max(...lines.map((l) => l.length * 6 - 1)), 150 / (lines.length * 9)))
  const top = 200 - ((lines.length * 9 - 2) * unit) / 2 + 6
  lines.forEach((line, n) => {
    const start = Math.round((WIDTH - (line.length * 6 - 1) * unit) / 2)
    ;[...line].forEach((char, i) => {
      PIXEL_FONT[char]?.forEach((bits, y) => {
        ;[...bits].forEach((bit, x) => {
          if (bit !== '1') return
          const px = start + (i * 6 + x) * unit
          const py = Math.round(top) + (n * 9 + y) * unit
          rects.push([px, py, unit, unit, mix(hex('#ffffff'), accent, y / 7)])
        })
      })
    })
  })

  const width = WIDTH * SCALE
  const height = HEIGHT * SCALE
  const pixels = new Array(width * height).fill(dark)
  for (const [x, y, w, h, color] of rects) {
    for (let row = y * SCALE; row < Math.min(height, (y + h) * SCALE); row++) {
      pixels.fill(color, row * width + x * SCALE, row * width + Math.min(width, (x + w) * SCALE))
    }
  }
  savePixels(target, width, height, (x, y) => pixels[y * width + x])
}
