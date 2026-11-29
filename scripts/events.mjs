// Prepara los carteles de los próximos eventos (necesita ffmpeg).
// Los originales van en media-src/events/ y se nombran en el campo "poster" de events.json.
//   npm run events
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { prepareImage, root } from './prepare-image.mjs'

const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const events = read('src/data/events.json')
const previous = read('src/data/event-images.json')
const folder = join(root, 'media-src', 'events')
mkdirSync(folder, { recursive: true })

const images = {}
for (const event of events) {
  if (!event.poster) continue
  const original = join(folder, event.poster)
  if (existsSync(original)) {
    images[event.slug] = prepareImage(original, { slug: event.slug, folder: 'events', world: 'music' })
  } else if (previous[event.slug]) {
    images[event.slug] = previous[event.slug] // sin el original se conserva lo generado
  } else {
    console.warn('falta el cartel:', event.slug, original)
  }
}

writeFileSync(join(root, 'src/data/event-images.json'), JSON.stringify(images, null, 2) + '\n')
console.log(`Eventos: ${events.length}, con cartel: ${Object.keys(images).length}`)
