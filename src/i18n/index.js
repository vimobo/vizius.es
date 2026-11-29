import { ref } from 'vue'
import en from '../locales/en.json'
import es from '../locales/es.json'
import { format, lookup, pick, resolveLocale } from './core.js'

const messages = { es, en }
const INTL = { es: 'es-ES', en: 'en-US' }
const KEY = 'vx-lang'

function stored() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export const locale = ref(
  resolveLocale({
    query: new URLSearchParams(window.location.search).get('lang'),
    stored: stored(),
    languages: navigator.languages,
  }),
)

// `t`, `tr` y los formatos leen `locale`: las plantillas se actualizan solas.
export const t = (key, values) => format(lookup(messages[locale.value], key) ?? key, values)
export const tr = (value) => pick(value, locale.value)

export const formatNumber = (value, options) =>
  new Intl.NumberFormat(INTL[locale.value], options).format(value)

export const formatDate = (iso, options = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat(INTL[locale.value], { timeZone: 'UTC', ...options }).format(new Date(iso))

// El título y la descripción dependen además de la página: los pone App.vue (src/seo.js).
function describePage() {
  document.documentElement.lang = locale.value
}

/** Elección explícita del visitante: se recuerda para la próxima visita. */
export function setLocale(next) {
  locale.value = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // Sin almacenamiento, se volverá a deducir del navegador.
  }
  describePage()
}

describePage()
