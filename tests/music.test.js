import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { loudestStart, waveform } from '../scripts/audio.js'
import {
  bandLevel,
  clock,
  downloadName,
  filterReleases,
  newestFirst,
  playlist,
  RELEASE_TYPES,
  releaseFacet,
  yearsOf,
} from '../src/lib/music.js'

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))
const releases = read('src/data/releases.json')
const videos = read('src/data/videos.json')
const music = read('src/data/music.json')
const file = (url) => new URL(`../public${url}`, import.meta.url)

test('cada lanzamiento está completo y los identificadores no se repiten', () => {
  const slugs = new Set()
  for (const release of releases) {
    assert.match(release.date, /^\d{4}-\d{2}-\d{2}$/, release.slug)
    assert.ok(['single', 'album', 'video'].includes(release.type), release.slug)
    assert.equal(Boolean(release.video), release.type === 'video', release.slug)
    assert.ok(release.tracks.length, release.slug)
    if (release.type !== 'album') assert.equal(release.tracks.length, 1, release.slug)
    for (const key of [release.slug, ...release.tracks.map((t) => `t:${t.slug}`)]) {
      assert.ok(!slugs.has(key), `repetido: ${key}`)
      slugs.add(key)
    }
  }
})

test('toda la discografía tiene audio o vídeo y enlaces a Spotify y YouTube', () => {
  const tracks = releases.flatMap((release) => release.tracks)
  for (const track of tracks) {
    assert.match(track.spotify ?? '', /^[A-Za-z0-9]{22}$/, track.slug)
    assert.match(track.youtube ?? '', /^[\w-]{11}$/, track.slug)
    assert.ok(music.previews[track.slug], `sin sonido: ${track.slug} (npm run music)`)
  }
  assert.equal(new Set(tracks.map((t) => t.spotify)).size, tracks.length)
  assert.equal(new Set(tracks.map((t) => t.youtube)).size, tracks.length)
})

test('los años salen de las fechas y los filtros se combinan', () => {
  const years = yearsOf(releases)
  assert.deepEqual(years, [...years].sort().reverse())
  const albums = filterReleases(releases, { year: '2024', type: 'album' })
  assert.deepEqual(albums.map((r) => r.slug), ['mr-teknoman'])
  const counts = releaseFacet(releases, { year: '2026', type: null }, 'type', RELEASE_TYPES)
  const total = counts.reduce((sum, option) => sum + option.count, 0)
  assert.equal(total, filterReleases(releases, { year: '2026' }).length)
})

test('la lista de reproducción va de lo nuevo a lo antiguo y solo con preview', () => {
  const list = playlist(releases, music.previews)
  assert.equal(list.length, Object.keys(music.previews).length)
  assert.ok(list.every((track, i) => i === 0 || list[i - 1].date >= track.date))
  assert.equal(newestFirst(releases)[0].slug, 'odamar')
})

test('cada archivo generado existe', () => {
  for (const release of releases) {
    assert.ok(music.covers[release.slug], `sin portada: ${release.slug} (npm run music)`)
  }
  for (const video of videos) assert.ok(music.thumbs[video.id], `sin miniatura: ${video.id}`)
  for (const entry of [...Object.values(music.covers), ...Object.values(music.thumbs)]) {
    for (const url of [entry.thumb, entry.points, entry.blur]) assert.ok(existsSync(file(url)), url)
  }
  for (const preview of Object.values(music.previews)) {
    assert.ok(existsSync(file(preview.url)), preview.url)
    assert.ok(preview.peaks.every((p) => p >= 0 && p <= 1))
  }
})

test('los vídeos sustituyen a sus singles en la discografía', () => {
  const list = playlist(releases, music.previews).filter((item) => item.video)
  assert.deepEqual(list.map((item) => item.slug), ['odamar', 'devocion'])
  for (const item of list) {
    assert.ok(videos.some((video) => video.id === item.youtube), item.slug)
    assert.ok(item.width > 0 && item.height > 0, item.slug)
    assert.match(item.url, /^\/video\//)
  }
})

test('todo se puede recorrer entero y empieza dentro de la canción', () => {
  const tracks = releases.flatMap((r) => r.tracks)
  for (const [slug, preview] of Object.entries(music.previews)) {
    const track = tracks.find((t) => t.slug === slug)
    assert.ok(track, slug)
    // Dura lo que la canción (el vídeo o el máster pueden variar unos segundos).
    assert.ok(Math.abs(preview.duration - track.duration) <= 12, `${slug}: ${preview.duration} s`)
    assert.ok(preview.start >= 0 && preview.start < preview.duration - 20, slug)
  }
})

test('el tramo con más energía se elige para la preview', () => {
  const rate = 100
  const samples = new Int16Array(rate * 200)
  samples.fill(100)
  samples.fill(9000, rate * 120, rate * 170)
  const start = loudestStart(samples, rate, 45)
  assert.ok(start >= 114 && start <= 126, `empieza en ${start}`)
  assert.equal(loudestStart(samples.subarray(0, rate * 20), rate, 45), 0)
  const peaks = waveform(samples, 20)
  assert.equal(peaks.length, 20)
  assert.equal(Math.max(...peaks), 1)
})

test('cada canción se puede descargar con un nombre válido, salvo que se desactive', () => {
  for (const track of releases.flatMap((release) => release.tracks)) {
    const preview = music.previews[track.slug]
    if (track.download === false) {
      assert.equal(preview.download, undefined, track.slug)
      continue
    }
    assert.equal(preview.download, `/api/download.php?track=${track.slug}`, `${track.slug} (npm run music)`)
    // Los archivos de 320 kbps viven fuera de la carpeta pública.
    assert.ok(!existsSync(new URL(`../public/descargas/${track.slug}.mp3`, import.meta.url)))
    const folder = new URL(`../descargas/`, import.meta.url)
    if (!existsSync(folder)) continue
    const entry = JSON.parse(readFileSync(new URL(`catalogo.json`, folder), `utf8`))[track.slug]
    assert.equal(entry?.name, downloadName(track.title), track.slug)
    assert.ok(existsSync(new URL(entry.file, folder)), entry.file)
    assert.doesNotMatch(downloadName(track.title), /[\\/:*?"<>|]/)
  }
  assert.equal(downloadName('A/B: "C"?'), 'VIZIUS_X - A B C.mp3')
})

test('formatos y niveles', () => {
  assert.equal(clock(65.9), '1:05')
  assert.equal(clock(-1), '0:00')
  assert.equal(bandLevel([255, 255, 0, 0], 0, 2), 1)
  assert.equal(bandLevel([255, 255, 0, 0], 2, 4), 0)
})
