// Reglas de las demos: cómo se abren, con qué permisos y si responden. Sin Vue.

const isWeb = (url) => /^https?:\/\//i.test(url ?? '')
// Una ruta de la propia web, como «/juegos/…». «//otro.sitio» o «/\\otro.sitio» no lo son.
const isLocal = (url) => /^\/(?![\/\\])/.test(url ?? '')

/** `iframe`, `api`, `external` o `null` si el proyecto no tiene demo. */
export function resolveMode(project, pageProtocol = 'https:') {
  if (!isWeb(project.demoUrl) && !isLocal(project.demoUrl)) return null
  if (project.mode === 'external') return 'external'
  // El navegador bloquea una demo sin HTTPS dentro de una página segura.
  if (pageProtocol === 'https:' && project.demoUrl.startsWith('http:')) return 'external'
  return project.mode === 'api' ? 'api' : 'iframe'
}

/** Dirección que se abre: una demo propia y traducida recibe el idioma de la web. */
export function demoSource(project, lang) {
  if (!project.localized || !isLocal(project.demoUrl)) return project.demoUrl
  return `${project.demoUrl}?lang=${lang}`
}

/**
 * Permisos mínimos del iframe. Si la demo compartiera origen con la web, darle
 * `allow-same-origin` le permitiría salirse del aislamiento, así que no se le da.
 */
export function sandboxFor(url, siteOrigin, { self = false } = {}) {
  const sameOrigin = new URL(url, siteOrigin).origin === siteOrigin
  // La propia web es código de confianza y lo necesita: sin su origen no carga sus módulos.
  return ['allow-scripts', 'allow-forms', 'allow-popups', 'allow-modals']
    .concat(sameOrigin && !self ? [] : ['allow-same-origin'])
    .join(' ')
}

/**
 * ¿Responde la demo? Con `healthUrl` se exige una respuesta correcta; sin ella
 * basta con que el servidor conteste (`no-cors` solo falla si no hay conexión).
 */
export async function probe(project, fetcher = fetch, timeout = 7000) {
  const signal = AbortSignal.timeout(timeout)
  try {
    if (project.healthUrl) {
      return (await fetcher(project.healthUrl, { cache: 'no-store', signal })).ok
    }
    await fetcher(project.demoUrl, { mode: 'no-cors', cache: 'no-store', signal })
    return true
  } catch {
    return false
  }
}
