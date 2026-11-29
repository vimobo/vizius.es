// Cálculos sobre los datos de GitHub, sin red: se pueden probar.

/** Porcentaje de cada lenguaje según los bytes de todos los repositorios. */
export function languageShares(perRepo, top = 6) {
  const bytes = {}
  for (const repo of perRepo) {
    for (const [name, size] of Object.entries(repo)) bytes[name] = (bytes[name] ?? 0) + size
  }
  const total = Object.values(bytes).reduce((sum, size) => sum + size, 0)
  if (!total) return []
  const sorted = Object.entries(bytes).sort((a, b) => b[1] - a[1])
  const shares = sorted.slice(0, top).map(([name, size]) => ({ name, share: size / total }))
  const rest = sorted.slice(top).reduce((sum, [, size]) => sum + size, 0)
  if (rest) shares.push({ name: null, share: rest / total }) // null = resto
  return shares.map((item) => ({ ...item, share: Number(item.share.toFixed(4)) }))
}

const DAY = 864e5
const iso = (time) => new Date(time).toISOString().slice(0, 10)

/**
 * Commits por día en las últimas 53 semanas, empezando en lunes.
 * `counts` es una lista ordenada, un número por día, hasta `now` incluido.
 */
export function activityByDay(dates, now, weeks = 53) {
  const end = Date.parse(iso(now))
  const weekday = (new Date(end).getUTCDay() + 6) % 7 // lunes = 0
  const start = end - ((weeks - 1) * 7 + weekday) * DAY
  const counts = new Array((end - start) / DAY + 1).fill(0)
  for (const date of dates) {
    const index = (Date.parse(iso(date)) - start) / DAY
    if (index >= 0 && index < counts.length) counts[index] += 1
  }
  return {
    from: iso(start),
    to: iso(end),
    total: counts.reduce((sum, n) => sum + n, 0),
    counts,
  }
}
