// Lo que ven los buscadores y las redes: título, descripción, direcciones por idioma, datos
// estructurados y un HTML con el texto de cada página. Sin Vue ni navegador: lo usan la web al
// navegar y scripts/seo.mjs al compilar.
import { LOCALES } from '../i18n/core.js'

const OG_LOCALE = { es: 'es_ES', en: 'en_US' }
export const IMAGE_SIZE = { width: 1200, height: 630 }
export const PROFILE_NAMES = { instagram: 'Instagram', spotify: 'Spotify', youtube: 'YouTube', github: 'GitHub' }

/** Texto seguro dentro de HTML y de atributos entre comillas. */
export const escape = (value) =>
  String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/** Dirección completa de una página; sin idioma es la que se adapta al visitante. */
export function pageUrl(seo, page, lang) {
  return `${seo.site}${seo.pages[page].path}${LOCALES.includes(lang) ? `?lang=${lang}` : ''}`
}

/**
 * Datos de cabecera de una página. `locale` es el idioma que se muestra y `urlLang` el que
 * aparece en la dirección (`?lang=`), que decide cuál es la dirección canónica.
 */
export function pageMeta(seo, page, locale, urlLang) {
  const key = seo.pages[page] ? page : 'home'
  const data = seo.pages[key]
  return {
    page: key,
    locale,
    siteName: seo.name,
    title: data.title[locale],
    description: data.description[locale],
    canonical: pageUrl(seo, key, urlLang),
    alternates: [
      ...LOCALES.map((lang) => ({ lang, href: pageUrl(seo, key, lang) })),
      { lang: 'x-default', href: pageUrl(seo, key) },
    ],
    image: `${seo.site}${data.image}`,
    ogLocale: OG_LOCALE[locale],
    ogAlternate: LOCALES.filter((lang) => lang !== locale).map((lang) => OG_LOCALE[lang]),
  }
}

/** Etiquetas como lista de [elemento, atributos], para escribirlas o actualizarlas. */
export function headTags(meta) {
  const property = (name, content) => ['meta', { property: name, content }]
  const named = (name, content) => ['meta', { name, content }]
  return [
    named('description', meta.description),
    ['link', { rel: 'canonical', href: meta.canonical }],
    ...meta.alternates.map((a) => ['link', { rel: 'alternate', hreflang: a.lang, href: a.href }]),
    property('og:type', 'website'),
    property('og:site_name', meta.siteName),
    property('og:title', meta.title),
    property('og:description', meta.description),
    property('og:url', meta.canonical),
    property('og:image', meta.image),
    property('og:image:width', String(IMAGE_SIZE.width)),
    property('og:image:height', String(IMAGE_SIZE.height)),
    property('og:image:alt', meta.title),
    property('og:locale', meta.ogLocale),
    ...meta.ogAlternate.map((value) => property('og:locale:alternate', value)),
    named('twitter:card', 'summary_large_image'),
  ]
}

export const tagToHtml = ([element, attributes]) =>
  `<${element} ${Object.entries(attributes).map(([k, v]) => `${k}="${escape(v)}"`).join(' ')} />`

const spotifyAlbum = (release) => `https://open.spotify.com/album/${release.spotify}`
const projectUrl = (seo, project) =>
  project.repo ?? (project.demoUrl ? new URL(project.demoUrl, `${seo.site}/`).href : undefined)
const pick = (value, locale) => (value && typeof value === 'object' ? value[locale] : value)

/** Datos estructurados (schema.org): quién es la persona, el artista y qué hay en la página. */
export function structuredData(meta, { seo, projects, releases, bookings }) {
  const id = (name) => `${seo.site}/#${name}`
  const { spotify, youtube, instagram } = seo.profiles
  // Otras formas de escribir el nombre con las que también se busca.
  const otherNames = seo.person.alternateNames.filter((name) => name !== seo.name)
  const graph = [
    {
      '@type': 'WebSite',
      '@id': id('web'),
      url: `${seo.site}/`,
      name: seo.name,
      alternateName: otherNames,
      inLanguage: LOCALES,
      author: { '@id': id('persona') },
    },
    {
      '@type': 'Person',
      '@id': id('persona'),
      name: seo.person.name,
      alternateName: seo.person.alternateNames,
      url: `${seo.site}/`,
      sameAs: Object.values(seo.profiles),
      knowsAbout: ['PHP', 'JavaScript', 'Vue', 'Web development', 'Music production', 'DJ'],
    },
    {
      '@type': 'MusicGroup',
      '@id': id('artista'),
      name: seo.name,
      alternateName: otherNames,
      // La web oficial del artista es la portada, no su apartado de música.
      url: `${seo.site}/`,
      genre: bookings.styles,
      sameAs: [spotify, youtube, instagram],
      member: { '@id': id('persona') },
    },
  ]
  const list = (items) => ({
    '@type': 'ItemList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })),
  })
  if (meta.page === 'code') {
    graph.push(
      list(
        projects.map((project) => ({
          '@type': 'CreativeWork',
          name: pick(project.title, meta.locale),
          description: pick(project.description, meta.locale),
          url: projectUrl(seo, project),
          creator: { '@id': id('persona') },
        })),
      ),
    )
  }
  if (meta.page === 'music') {
    graph.push(
      list(
        releases.map((release) => ({
          '@type': release.type === 'album' ? 'MusicAlbum' : 'MusicRecording',
          name: release.title,
          datePublished: release.date,
          url: spotifyAlbum(release),
          byArtist: { '@id': id('artista') },
        })),
      ),
    )
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

/**
 * El texto de la página en HTML sencillo. Lo leen los buscadores y las redes que no ejecutan
 * JavaScript; la aplicación lo sustituye en cuanto arranca.
 */
export function fallbackHtml(meta, { seo, messages, profile, skills, artist, projects, releases, bookings }) {
  const { locale, page } = meta
  const t = (key) => key.split('.').reduce((node, part) => node[part], messages[locale])
  const link = (href, text) => `<a href="${escape(href)}">${escape(text)}</a>`
  const paragraphs = (list) => list.map((text) => `<p>${escape(text)}</p>`).join('')
  const nav = [
    ['home', seo.name],
    ['code', t('home.code')],
    ['music', t('home.music')],
  ]
    // En español la portada se enlaza sin parámetros, para que todo apunte a una sola dirección.
    .map(([name, text]) => link(name === 'home' && locale === 'es' ? '/' : `${seo.pages[name].path}?lang=${locale}`, text))
    .join(' · ')

  let body = ''
  if (page === 'home') {
    body = ['code', 'music']
      .map((world) => {
        const data = profile.worlds[world]
        return `<h2>${link(`${seo.pages[world].path}?lang=${locale}`, data.title[locale])}</h2><p>${escape(data.summary[locale])}</p>`
      })
      .join('')
    body += paragraphs([artist.bio[locale][0], ...profile.about[locale]])
  } else if (page === 'code') {
    const items = projects.map((project) => {
      const url = projectUrl(seo, project)
      const title = pick(project.title, locale)
      return `<li><h3>${url ? link(url, title) : escape(title)}</h3><p>${escape(project.description[locale])} (${escape(project.stack.join(', '))})</p></li>`
    })
    const known = Object.entries(skills)
      .map(([group, list]) => `<h2>${escape(t(`code.skills.${group}`))}</h2><p>${escape(list.map((x) => x.name).join(', '))}</p>`)
      .join('')
    body = `${paragraphs(profile.about[locale])}${known}<h2>${escape(t('code.nav.projects'))}</h2><ul>${items.join('')}</ul>`
  } else {
    const items = releases.map((release) => {
      const tracks = release.tracks.length > 1 ? ` — ${escape(release.tracks.map((x) => x.title).join(', '))}` : ''
      return `<li>${link(spotifyAlbum(release), release.title)} <time datetime="${release.date}">${release.date}</time>${tracks}</li>`
    })
    body = `${paragraphs(artist.bio[locale])}<p>${escape(bookings.styles.join(', '))}</p><h2>${escape(t('music.nav.discography'))}</h2><ul>${items.join('')}</ul>`
  }
  const profiles = Object.entries(seo.profiles)
    .map(([name, href]) => link(href, PROFILE_NAMES[name] ?? name))
    .join(' · ')
  return `<main class="seo"><h1>${escape(meta.title)}</h1><p>${escape(meta.description)}</p><nav>${nav}</nav>${body}<p>${profiles}</p></main>`
}

/** La plantilla compilada (dist/index.html) convertida en la página pedida. */
export function renderPage(template, meta, data) {
  const json = JSON.stringify(structuredData(meta, data)).replaceAll('<', '\\u003c')
  const head = [
    ...headTags(meta).filter(([, a]) => a.name !== 'description').map(tagToHtml),
    `<script type="application/ld+json">${json}</script>`,
    // Solo se ve si la aplicación no llega a arrancar.
    '<style>.seo{max-width:44rem;margin:0 auto;padding:24px;font:16px/1.6 system-ui,sans-serif;color:#eef2f8;opacity:0;animation:seo 0s 6s forwards}.seo a{color:#5c9dff}@keyframes seo{to{opacity:1}}html,body{background:#030308}</style>',
  ].join('\n    ')
  const swap = (html, from, to) => {
    if (!from.test(html)) throw new Error(`La plantilla ha cambiado: no aparece ${from}`)
    return html.replace(from, () => to)
  }
  let html = swap(template, /<html lang="\w+">/, `<html lang="${meta.locale}">`)
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${escape(meta.title)}</title>`)
  html = swap(html, /<meta name="description"[^>]*>/, tagToHtml(['meta', { name: 'description', content: meta.description }]))
  html = swap(html, /<\/head>/, `  ${head}\n  </head>`)
  return swap(html, /<div id="app"><\/div>/, `<div id="app">${fallbackHtml(meta, data)}</div>`)
}

/** Todas las direcciones con sus equivalentes en cada idioma. */
export function sitemap(seo) {
  const urls = Object.keys(seo.pages).flatMap((page) => {
    const { alternates } = pageMeta(seo, page, 'es')
    const links = alternates
      .map((a) => `    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${escape(a.href)}"/>`)
      .join('\n')
    return alternates.map((a) => `  <url>\n    <loc>${escape(a.href)}</loc>\n${links}\n  </url>`)
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`
}

export const robots = (seo) => `User-agent: *
Disallow: /api/

Sitemap: ${seo.site}/sitemap.xml
`
