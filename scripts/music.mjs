// Prepara la música: descarga portadas y miniaturas, comprime cada canción y vídeo,
// busca su momento más fuerte y calcula la forma de onda. Los originales no se tocan.
//   npm run music            (usa lo ya descargado)
//   MUSIC_DIR=... npm run music
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { downloadName } from '../src/lib/music.js'
import { loudestStart, waveform } from './audio.js'
import { prepareImage, root } from './prepare-image.mjs'

const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const config = read('music.config.json')
const releases = read('src/data/releases.json')
const videos = read('src/data/videos.json')
const audioDir = process.env.MUSIC_DIR ?? config.audioDir
const images = join(root, 'media-src', 'images')
const audioOut = join(root, 'public', 'audio')
mkdirSync(images, { recursive: true })
mkdirSync(audioOut, { recursive: true })

const previous = existsSync(join(root, 'src/data/music.json'))
  ? read('src/data/music.json')
  : { covers: {}, thumbs: {}, previews: {} }
const result = { covers: {}, thumbs: {}, previews: {} }

async function download(target, urls) {
  if (existsSync(target)) return true
  for (const url of urls) {
    const response = await fetch(url, { headers: { 'User-Agent': 'portfolio-build-script' } })
    if (response.ok && response.headers.get('content-type')?.startsWith('image/')) {
      writeFileSync(target, Buffer.from(await response.arrayBuffer()))
      return true
    }
  }
  console.warn('no se pudo descargar', urls[0])
  return false
}

// Portadas de Spotify (la propia portada de cada lanzamiento).
for (const release of releases) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(release.date)) throw new Error(`Fecha no válida: ${release.slug}`)
  const file = join(images, `music--${release.slug}.jpg`)
  if (await download(file, [`https://i.scdn.co/image/${release.cover}`])) {
    result.covers[release.slug] = prepareImage(file, { slug: release.slug, folder: 'music', world: 'music' })
  }
}

// Miniaturas de YouTube.
for (const video of videos) {
  const file = join(images, `video--${video.id}.jpg`)
  const base = `https://i.ytimg.com/vi/${video.id}`
  if (await download(file, [`${base}/maxresdefault.jpg`, `${base}/sddefault.jpg`, `${base}/hqdefault.jpg`])) {
    result.thumbs[video.id] = prepareImage(file, { slug: video.id, folder: 'videos', world: 'music' })
  }
}

// Canciones y vídeos enteros. La preview empieza en el tramo con más energía.
const videoOut = join(root, 'public', 'video')
mkdirSync(videoOut, { recursive: true })

const RATE = 4000
const decode = (input, limit = []) => {
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', ...limit, '-i', input, '-vn', '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'],
    { maxBuffer: 1 << 28 },
  )
  return new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength >> 1)
}

// Volumen igualado en dos pasadas: un ajuste lineal que no aplasta la dinámica.
const TARGET = 'loudnorm=I=-14:TP=-1.5:LRA=11'
function normalise(input, limit = []) {
  const { stderr } = spawnSync(
    'ffmpeg',
    ['-hide_banner', ...limit, '-i', input, '-vn', '-af', `${TARGET}:print_format=json`, '-f', 'null', '-'],
    { maxBuffer: 1 << 26 },
  )
  const m = JSON.parse(stderr.toString().match(/\{[^{}]*"input_i"[^{}]*\}/)[0])
  return `${TARGET}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
}

const probe = (file, entries) =>
  JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', entries,
    '-of', 'json', file]).toString())

for (const release of releases) {
  for (const track of release.tracks) {
    const isVideo = Boolean(release.video)
    if (!isVideo && !track.source) continue
    // Una ruta completa se respeta; un nombre suelto se busca en la carpeta de audios.
    const source = isVideo ? config.videos?.[release.video] : resolve(audioDir, track.source)
    const file = `${track.slug}.${isVideo ? 'mp4' : 'mp3'}`
    const target = join(isVideo ? videoOut : audioOut, file)
    const before = previous.previews[track.slug]

    if (!source || !existsSync(source)) {
      // Sin los originales se conserva lo ya generado.
      if (before && existsSync(target)) result.previews[track.slug] = before
      else console.warn('falta el original:', track.slug, source ?? '')
      continue
    }

    // No se vuelve a codificar lo que no ha cambiado.
    const { size, mtimeMs } = statSync(source)
    // Los segundos de silencio que sobran en un archivo se recortan sin tocar el original.
    const limit = [
      ...(track.trimStart ? ['-ss', String(track.trimStart)] : []),
      ...(track.trimEnd ? ['-to', String(track.trimEnd)] : []),
    ]
    const stamp = [size, Math.round(mtimeMs), ...limit].join(':')
    const window = track.previewSeconds ?? config.previewSeconds
    if (before?.stamp === stamp && existsSync(target) && track.previewStart === undefined) {
      result.previews[track.slug] = before
      continue
    }

    const start = track.previewStart ?? loudestStart(decode(source, limit), RATE, window)
    const video = isVideo
      ? ['-vf', "scale='min(640,iw)':-2", '-c:v', 'libx264', '-preset', 'medium', '-crf', '27',
          '-maxrate', '1400k', '-bufsize', '2800k', '-pix_fmt', 'yuv420p', '-c:a', 'aac']
      : ['-vn', '-c:a', 'libmp3lame']
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...limit, '-i', source, '-af', normalise(source, limit), '-ar', '44100',
      ...video, '-b:a', '160k', '-map_metadata', '-1', ...(isVideo ? ['-movflags', '+faststart'] : []),
      target])

    const duration = Number(probe(target, 'format=duration').format.duration)
    result.previews[track.slug] = {
      url: `/${isVideo ? 'video' : 'audio'}/${file}`,
      start,
      duration: Number(duration.toFixed(2)),
      peaks: waveform(decode(target), 120),
      stamp,
      ...(isVideo && { video: true, ...probe(target, 'stream=width,height').streams[0] }),
    }
    console.log(isVideo ? 'vídeo' : 'audio', track.slug, `empieza en ${start} s de ${Math.round(duration)}`)
  }
}

// En Windows no se puede sustituir un archivo que algo está leyendo (el servidor de desarrollo
// mientras suena, o el antivirus), pero sí escribir dentro de él.
function replace(from, to) {
  try {
    renameSync(from, to)
  } catch (error) {
    if (!['EPERM', 'EACCES', 'EBUSY'].includes(error.code)) throw error
    copyFileSync(from, to)
    rmSync(from)
  }
}

// Descargas: MP3 a 320 kbps sacado del máster, sin cambiar su volumen. Van fuera de la carpeta
// pública y solo las entrega public/api/download.php, con límites.
// Con "download": false en releases.json una canción no se ofrece.
const BITRATE = '320k'
const downloads = join(root, 'descargas')
mkdirSync(downloads, { recursive: true })
// Por si la carpeta acaba dentro de la web: Apache no la servirá.
writeFileSync(join(downloads, '.htaccess'), 'Require all denied\n')
const catalogFile = join(downloads, 'catalogo.json')
const known = existsSync(catalogFile) ? JSON.parse(readFileSync(catalogFile, 'utf8')) : {}
const catalog = {}

for (const release of releases) {
  for (const track of release.tracks) {
    const preview = result.previews[track.slug]
    if (!preview) continue
    delete preview.download
    if (track.download === false) continue
    const file = `${track.slug}.mp3`
    const target = join(downloads, file)
    const original = track.source ? resolve(audioDir, track.source) : config.videos?.[release.video]
    const tags = { title: track.title, artist: 'VIZIUS_X', album: release.title, date: release.date.slice(0, 4) }
    const limit = [
      ...(track.trimStart ? ['-ss', String(track.trimStart)] : []),
      ...(track.trimEnd ? ['-to', String(track.trimEnd)] : []),
    ]
    let stamp = known[track.slug]?.stamp
    if (original && existsSync(original)) {
      const { size, mtimeMs } = statSync(original)
      const wanted = JSON.stringify([size, Math.round(mtimeMs), limit, BITRATE, tags])
      if (wanted !== stamp || !existsSync(target)) {
        const temporary = join(downloads, `${track.slug}.tmp.mp3`)
        execFileSync('ffmpeg', ['-v', 'error', '-y', ...limit, '-i', original, '-vn', '-map_metadata', '-1',
          '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', BITRATE,
          ...Object.entries(tags).flatMap(([key, value]) => ['-metadata', `${key}=${value}`]),
          '-id3v2_version', '3', temporary])
        replace(temporary, target)
        console.log('descarga', track.slug)
      }
      stamp = wanted
    }
    if (!existsSync(target)) {
      console.warn('falta el original para la descarga:', track.slug)
      continue
    }
    catalog[track.slug] = { file, name: downloadName(track.title), stamp }
    preview.download = `/api/download.php?track=${track.slug}`
  }
}
// Lo que ya no se ofrece no se queda en la carpeta.
for (const name of readdirSync(downloads)) {
  if (name.endsWith('.mp3') && !catalog[name.slice(0, -4)]) rmSync(join(downloads, name))
}
writeFileSync(catalogFile, JSON.stringify(catalog, null, 2) + '\n')

writeFileSync(join(root, 'src', 'data', 'music.json'), JSON.stringify(result) + '\n')
console.log(
  `Música: ${Object.keys(result.covers).length} portadas, ${Object.keys(result.thumbs).length} miniaturas, ${Object.keys(result.previews).length} reproducibles`,
)
