// Próximos eventos: cuáles se muestran y a dónde lleva cada enlace.

/** Fecha local en formato AAAA-MM-DD. */
export function dayOf(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

/**
 * Los que aún no han pasado, del más cercano al más lejano.
 * Los de ejemplo solo se incluyen si se piden (en desarrollo).
 */
export function upcoming(events, today, { examples = false } = {}) {
  return events
    .filter((event) => (examples || !event.example) && (event.endDate ?? event.date) >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))
}

const WEB = /^https?:\/\/[^\s]+$/i
const EMAIL = /^(?:mailto:)?([^\s@:/?]+@[^\s@:/?]+\.[^\s@:/?]+)$/i
const PHONE = /^(?:tel:)?(\+?[\d\s().-]{6,})$/i
const HANDLE = /^@([\w.]{1,30})$/

/**
 * Dirección de un contacto o una publicación: web, @usuario de Instagram, correo o teléfono.
 * Cualquier otra cosa (por ejemplo `javascript:`) se descarta.
 */
export function linkFor(value) {
  const text = String(value ?? '').trim()
  if (WEB.test(text)) return { href: text, external: true }
  const handle = text.match(HANDLE)
  if (handle) return { href: `https://www.instagram.com/${handle[1]}/`, external: true }
  const email = text.match(EMAIL)
  if (email) return { href: `mailto:${email[1]}`, external: false }
  const phone = text.match(PHONE)
  if (phone) return { href: `tel:${phone[1].replace(/[^\d+]/g, '')}`, external: false }
  return null
}
