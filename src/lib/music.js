// Discografía: orden, filtros y lista de reproducción. Sin Vue.

export const RELEASE_TYPES = ['single', 'album', 'video']

export const yearOf = (release) => release.date.slice(0, 4)

export const newestFirst = (releases) => [...releases].sort((a, b) => b.date.localeCompare(a.date))

/** Los años salen de las fechas: no se mantienen a mano. */
export const yearsOf = (releases) => [...new Set(releases.map(yearOf))].sort().reverse()

export function filterReleases(releases, { year = null, type = null } = {}) {
  return releases.filter(
    (release) => (!year || yearOf(release) === year) && (!type || release.type === type),
  )
}

export function releaseFacet(releases, filters, key, values) {
  return values.map((value) => ({
    value,
    count: filterReleases(releases, { ...filters, [key]: value }).length,
  }))
}

/** Lo que se puede reproducir, en el mismo orden en que se muestra. */
export function playlist(releases, previews) {
  return newestFirst(releases).flatMap((release) =>
    release.tracks
      .filter((track) => previews[track.slug])
      .map((track) => ({
        slug: track.slug,
        title: track.title,
        date: track.date ?? release.date,
        release: release.slug,
        youtube: release.video ?? null,
        ...previews[track.slug],
      })),
  )
}

/** Nombre del archivo al descargar, sin caracteres que Windows o macOS rechacen. */
export const downloadName = (title) =>
  `VIZIUS_X - ${title.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()}.mp3`

export function clock(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** Energía de una banda del espectro (valores de 0 a 255), entre 0 y 1. */
export function bandLevel(spectrum, from, to) {
  let sum = 0
  for (let i = from; i < to; i++) sum += spectrum[i]
  return sum / ((to - from) * 255)
}
