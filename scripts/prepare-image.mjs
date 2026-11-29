// Genera las versiones que usa la web a partir de una imagen original (necesita ffmpeg).
import { execFileSync } from 'node:child_process'
import { mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { extractPalette } from './palette.js'

export const root = join(import.meta.dirname, '..')

const run = (tool, args, options) => execFileSync(tool, args, { maxBuffer: 1 << 24, ...options })
const fit = (size) => `scale=${size}:${size}:force_original_aspect_ratio=decrease`

/**
 * Una versión nítida a un ancho dado. En interfaces de colores planos el WebP sin pérdida
 * conserva el texto intacto y apenas pesa más, así que se prueba junto al normal.
 */
function sharp(input, target, width) {
  const exact = `${target}.sin-perdida.webp`
  const common = ['-v', 'error', '-y', '-i', input, '-vf',
    `scale=${width}:-2:flags=lanczos+accurate_rnd+full_chroma_int`, '-frames:v', '1', '-compression_level', '6']
  run('ffmpeg', [...common, '-quality', '90', target])
  run('ffmpeg', [...common, '-lossless', '1', '-pix_fmt', 'bgra', exact])
  if (statSync(exact).size <= statSync(target).size * 1.35) renameSync(exact, target)
  else rmSync(exact)
}

/**
 * Crea miniatura, textura de partículas y base desenfocada en public/media/<folder>.
 * Con `widths`, la imagen que se ve se genera en varios anchos para que el navegador elija
 * según la pantalla. Devuelve los datos que necesita el motor.
 */
export function prepareImage(input, { slug, folder, world, widths }) {
  const output = join(root, 'public', 'media', folder)
  mkdirSync(output, { recursive: true })

  const encode = (name, filter, quality) =>
    run('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vf', filter, '-frames:v', '1',
      '-quality', String(quality), join(output, name)])

  const [width, height] = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height', '-of', 'csv=p=0', input])
    .toString().trim().split(',').map(Number)

  let thumb = `${slug}.webp`
  let srcset
  if (widths) {
    // Nunca se amplía: el ancho mayor es, como mucho, el del original.
    const sizes = [...new Set(widths.map((size) => Math.min(size, width)))]
    const versions = sizes.map((size) => {
      const name = `${slug}-${size}.webp`
      sharp(input, join(output, name), size)
      return { size, name }
    })
    thumb = (versions[1] ?? versions[0]).name // la intermedia, para quien no mira el srcset
    srcset = versions.map((v) => `/media/${folder}/${v.name} ${v.size}w`).join(', ')
  } else {
    encode(thumb, fit(480), 82) // miniatura sin alterar
  }
  encode(`${slug}-points.webp`, fit(256), 92) // color de las partículas
  encode(`${slug}-blur.webp`, `${fit(40)},gblur=sigma=1.6`, 85) // capa base

  const sample = run('ffmpeg', ['-v', 'error', '-i', input, '-vf', 'scale=48:48',
    '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])

  let light = 0
  for (let i = 0; i < sample.length; i += 3) {
    light += 0.299 * sample[i] + 0.587 * sample[i + 1] + 0.114 * sample[i + 2]
  }

  return {
    slug,
    world,
    aspect: Number((width / height).toFixed(4)),
    thumb: `/media/${folder}/${thumb}`,
    ...(srcset && { srcset }),
    points: `/media/${folder}/${slug}-points.webp`,
    blur: `/media/${folder}/${slug}-blur.webp`,
    palette: extractPalette(sample),
    brightness: Number((light / (sample.length / 3) / 255).toFixed(3)),
  }
}

/** Guarda píxeles generados por código como PNG. */
export function savePixels(target, width, height, pixel) {
  const buffer = Buffer.alloc(width * height * 3)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = pixel(x, y).map((v) => Math.round(Math.min(255, Math.max(0, v))))
      buffer.set(color, (y * width + x) * 3)
    }
  }
  run('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
    '-s', `${width}x${height}`, '-i', '-', '-frames:v', '1', target], { input: buffer })
}
