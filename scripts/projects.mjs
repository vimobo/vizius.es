// Prepara la vista previa de cada proyecto de src/data/projects.json a partir de una captura
// del proyecto en marcha, guardada como media-src/projects/<slug>.png (o .jpg, .webp).
// Con el campo `art`, la portada se dibuja con ese texto en píxeles (la captura, si la hay,
// se conserva sin usar). Un proyecto sin ninguna de las dos cosas se muestra sin imagen.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { drawArt } from './cover-art.mjs'
import { prepareImage, root } from './prepare-image.mjs'

// Anchos de la portada: móvil, escritorio y pantallas de alta densidad.
// Conviene que la captura mida al menos 1920 px de ancho.
const WIDTHS = [640, 1280, 1920]

const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const projects = read('src/data/projects.json')
const previous = read('src/data/project-images.json')
const source = join(root, 'media-src', 'projects')
const output = join(root, 'public', 'media', 'projects')
const drawn = join(root, 'media-src', 'art')
mkdirSync(source, { recursive: true })
mkdirSync(drawn, { recursive: true })

const result = {}
for (const project of projects) {
  const { slug } = project
  let screenshot = ['png', 'jpg', 'jpeg', 'webp']
    .map((ext) => join(source, `${slug}.${ext}`))
    .find(existsSync)
  if (project.art) {
    screenshot = join(drawn, `${slug}.png`)
    drawArt(screenshot, project)
  }
  if (screenshot) {
    result[slug] = prepareImage(screenshot, { slug, folder: 'projects', world: 'code', widths: WIDTHS })
  } else if (previous[slug]) {
    result[slug] = previous[slug] // sin el original se conserva lo generado
  } else {
    console.warn('sin captura:', slug)
  }
}

// Se borra lo que ya no usa ningún proyecto.
const used = new Set(
  Object.values(result).flatMap((i) => [
    i.thumb,
    i.points,
    i.blur,
    ...(i.srcset?.split(', ').map((entry) => entry.split(' ')[0]) ?? []),
  ]),
)
for (const name of existsSync(output) ? readdirSync(output) : []) {
  if (!used.has(`/media/projects/${name}`)) rmSync(join(output, name))
}

writeFileSync(join(root, 'src', 'data', 'project-images.json'), JSON.stringify(result, null, 2) + '\n')
console.log(`Proyectos: ${projects.length}, con captura: ${Object.keys(result).length}`)
