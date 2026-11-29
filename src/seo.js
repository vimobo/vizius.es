// Mantiene la cabecera del documento al día al cambiar de página o de idioma.
import { headTags } from './lib/seo.js'

// Atributos que identifican una etiqueta; el resto es su valor.
const KEYS = ['name', 'property', 'rel', 'hreflang']

export function applyMeta(meta) {
  document.title = meta.title
  // Las etiquetas repetibles se rehacen; las demás se actualizan donde estén.
  document.head
    .querySelectorAll('link[rel="alternate"][hreflang], meta[property="og:locale:alternate"]')
    .forEach((tag) => tag.remove())
  for (const [element, attributes] of headTags(meta)) {
    const selector =
      element +
      KEYS.filter((key) => key in attributes)
        .map((key) => `[${key}="${attributes[key]}"]`)
        .join('')
    const repeats = attributes.hreflang || attributes.property === 'og:locale:alternate'
    let tag = repeats ? null : document.head.querySelector(selector)
    if (!tag) {
      tag = document.createElement(element)
      document.head.append(tag)
    }
    for (const [key, value] of Object.entries(attributes)) tag.setAttribute(key, value)
  }
}
