// Lógica de idiomas sin navegador ni Vue, para poder probarla.

export const LOCALES = ['es', 'en']

/** La dirección manda; después lo elegido antes; después el idioma del navegador. */
export function resolveLocale({ query, stored, languages } = {}) {
  if (LOCALES.includes(query)) return query
  if (LOCALES.includes(stored)) return stored
  return /^es\b/i.test(languages?.[0] ?? '') ? 'es' : 'en'
}

export function lookup(messages, key) {
  return key.split('.').reduce((node, part) => node?.[part], messages)
}

export function format(text, values = {}) {
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in values ? values[name] : match))
}

/** Elige el idioma de un campo de contenido `{ es, en }`; el resto se devuelve igual. */
export function pick(value, locale) {
  if (value && typeof value === 'object' && !Array.isArray(value) && 'es' in value) {
    return value[locale] ?? value.es
  }
  return value
}
