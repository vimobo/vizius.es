// Descarga los datos públicos de GitHub y los guarda en src/data/github.json.
// Se ejecuta al construir la web: el navegador nunca habla con la API ni ve ningún token.
// Sin token hay 60 peticiones por hora; con la variable GITHUB_TOKEN, muchas más.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { activityByDay, languageShares } from './github-stats.js'
import { prepareImage, root } from './prepare-image.mjs'

const USER = 'vimobo'
const API = 'https://api.github.com'
const MAX_PAGES = 3

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'portfolio-build-script',
  ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
}

async function get(path) {
  const response = await fetch(path.startsWith('http') ? path : API + path, { headers })
  if (response.status === 409) return { data: [], next: null } // repositorio vacío
  if (!response.ok) {
    const left = response.headers.get('x-ratelimit-remaining')
    throw new Error(`GitHub respondió ${response.status} en ${path} (peticiones restantes: ${left})`)
  }
  const next = /<([^>]+)>;\s*rel="next"/.exec(response.headers.get('link') ?? '')?.[1] ?? null
  return { data: await response.json(), next }
}

async function getAll(path) {
  const items = []
  let url = path
  for (let page = 0; url && page < MAX_PAGES; page++) {
    const { data, next } = await get(url)
    items.push(...data)
    url = next
  }
  return items
}

// Si algo falla se aborta sin escribir: se conservan los datos anteriores.
const { data: user } = await get(`/users/${USER}`)
const repos = await getAll(`/users/${USER}/repos?per_page=100&sort=pushed`)
const own = repos.filter((repo) => !repo.fork)

const since = new Date(Date.now() - 371 * 864e5).toISOString()
const languages = []
const dates = []
for (const repo of own) {
  languages.push((await get(`/repos/${USER}/${repo.name}/languages`)).data)
  const commits = await getAll(
    `/repos/${USER}/${repo.name}/commits?author=${USER}&since=${since}&per_page=100`,
  )
  // Solo se guarda la fecha: nada de correos ni mensajes.
  dates.push(...commits.map((commit) => commit.commit.author.date))
}

const avatarSource = join(root, 'media-src', 'github-avatar')
mkdirSync(join(root, 'media-src'), { recursive: true })
const picture = await fetch(`${user.avatar_url}&s=512`)
if (!picture.ok) throw new Error(`No se pudo descargar el avatar (${picture.status})`)
writeFileSync(avatarSource, Buffer.from(await picture.arrayBuffer()))

const result = {
  generatedAt: new Date().toISOString(),
  user: {
    login: user.login,
    name: user.name,
    location: user.location,
    url: user.html_url,
    createdAt: user.created_at,
    publicRepos: user.public_repos,
    followers: user.followers,
    avatar: prepareImage(avatarSource, { slug: 'avatar', folder: 'github', world: 'code' }),
  },
  languages: languageShares(languages),
  activity: activityByDay(dates, new Date()),
  repos: own.map((repo) => ({
    name: repo.name,
    language: repo.language,
    url: repo.html_url,
    pushedAt: repo.pushed_at,
    stars: repo.stargazers_count,
  })),
}

writeFileSync(join(root, 'src', 'data', 'github.json'), JSON.stringify(result, null, 2) + '\n')
console.log(
  `GitHub: ${result.repos.length} repositorios propios, ${result.activity.total} commits en el último año`,
)
