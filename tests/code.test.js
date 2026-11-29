import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { activityByDay, languageShares } from '../scripts/github-stats.js'
import { activityLevel, toWeeks } from '../src/lib/activity.js'
import { facet, filterProjects, TYPE_FILTERS } from '../src/lib/projects.js'

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))
const projects = read('src/data/projects.json')

test('los filtros se combinan', () => {
  const result = filterProjects(projects, { tech: 'PHP', type: 'fullstack' })
  assert.ok(result.length > 0)
  assert.ok(result.every((p) => p.stack.includes('PHP') && p.type === 'fullstack'))
  assert.equal(filterProjects(projects).length, projects.length)
})

test('cada opción cuenta respetando el otro filtro', () => {
  const counts = facet(projects, { tech: 'PHP', type: null }, 'type', TYPE_FILTERS)
  const total = counts.reduce((sum, option) => sum + option.count, 0)
  assert.equal(total, filterProjects(projects, { tech: 'PHP' }).length)
})

test('cada proyecto está completo y las vistas previas existen', () => {
  const images = read('src/data/project-images.json')
  const slugs = new Set()
  for (const project of projects) {
    assert.ok(!slugs.has(project.slug), `repetido: ${project.slug}`)
    slugs.add(project.slug)
    assert.ok(TYPE_FILTERS.includes(project.type), project.slug)
    assert.ok(project.stack.length, project.slug)
    // LemonSqueezer es un trabajo en equipo alojado en la cuenta de un compañero.
    if (project.repo) assert.match(project.repo, /^https:\/\/github\.com\/(vimobo|ProfitCoder)\//)
    const image = images[project.slug]
    // Todo lo que se puede probar tiene su captura; sin demo puede faltar todavía.
    if (!image) {
      assert.equal(project.demoUrl, null, `sin captura: ${project.slug} (npm run projects)`)
      continue
    }
    // La portada se ofrece nítida en varios anchos, hasta pantallas de alta densidad.
    const versions = image.srcset.split(', ').map((entry) => entry.split(' '))
    const widths = versions.map(([, width]) => Number.parseInt(width, 10))
    assert.ok(widths.includes(1280) && Math.max(...widths) >= 1600, `portada pequeña: ${project.slug}`)
    for (const url of [image.thumb, image.points, image.blur, ...versions.map(([url]) => url)]) {
      assert.ok(existsSync(new URL(`../public${url}`, import.meta.url)), url)
    }
  }
})

test('los porcentajes de lenguajes suman uno y agrupan el resto', () => {
  const shares = languageShares([{ PHP: 60, CSS: 10 }, { JavaScript: 20, Shell: 10 }], 2)
  assert.deepEqual(shares.map((s) => s.name), ['PHP', 'JavaScript', null])
  assert.ok(Math.abs(shares.reduce((sum, s) => sum + s.share, 0) - 1) < 0.001)
  assert.deepEqual(languageShares([]), [])
})

test('la actividad cubre 53 semanas empezando en lunes', () => {
  const now = new Date('2026-11-26T18:00:00Z') // jueves
  const activity = activityByDay(
    ['2026-11-26T08:00:00Z', '2026-11-26T09:00:00Z', '2020-01-01T00:00:00Z'],
    now,
  )
  assert.equal(new Date(activity.from).getUTCDay(), 1)
  assert.equal(activity.to, '2026-11-26')
  assert.equal(activity.counts.length, 52 * 7 + 4)
  assert.equal(activity.counts.at(-1), 2)
  assert.equal(activity.total, 2)
  assert.equal(toWeeks(activity.counts).length, 53)
})

test('la intensidad va de 0 a 4', () => {
  assert.deepEqual([0, 1, 3, 7, 40].map(activityLevel), [0, 1, 2, 3, 4])
})

test('los datos de GitHub guardados no contienen correos ni tokens', () => {
  const text = readFileSync(new URL('../src/data/github.json', import.meta.url), 'utf8')
  assert.doesNotMatch(text, /[\w.+-]+@[\w-]+\.\w+/)
  assert.doesNotMatch(text, /gh[pousr]_[A-Za-z0-9]{20,}/)
})
