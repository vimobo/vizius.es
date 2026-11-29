// Utilidades comunes de los juegos. Script clásico: la demo corre en un iframe aislado.
;(function (root) {
  const COMMON = {
    es: { restart: 'Jugar de nuevo', start: 'Empezar' },
    en: { restart: 'Play again', start: 'Start' },
  }

  /** Idioma pedido en la dirección (?lang=) o el del navegador. */
  function language(search, preferred) {
    const asked = new URLSearchParams(search).get('lang')
    if (asked === 'es' || asked === 'en') return asked
    return String(preferred ?? '').startsWith('es') ? 'es' : 'en'
  }

  /** Textos del juego en el idioma activo; rellena `data-text` y devuelve la función `t`. */
  function setup(texts) {
    const lang = language(root.location.search, root.navigator.language)
    const messages = { ...COMMON[lang], ...texts[lang] }
    const t = (key, values = {}) =>
      String(messages[key] ?? key).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all)
    root.document.documentElement.lang = lang
    root.document.title = `${t('title')} · VIZIUS_X`
    for (const el of root.document.querySelectorAll('[data-text]')) el.textContent = t(el.dataset.text)
    return t
  }

  /** Mensaje bajo el tablero; `tone` puede ser 'good' o 'bad'. */
  function say(text, tone = '') {
    const status = root.document.querySelector('.status')
    status.textContent = text
    status.dataset.tone = tone
  }

  const put = (id, value) => (root.document.getElementById(id).textContent = value)

  const pick = (list, random = Math.random) => list[Math.floor(random() * list.length)]

  /** Mezcla sin sesgo (Fisher-Yates); no modifica la lista original. */
  function shuffle(list, random = Math.random) {
    const copy = [...list]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
  }

  /** Dibuja un icono de píxeles a partir de filas como '0110'. */
  function icon(rows, color = 'currentColor') {
    const cells = rows
      .flatMap((row, y) =>
        [...row].map((bit, x) => (bit === '0' ? '' : `<rect x="${x}" y="${y}" width="1" height="1"/>`)),
      )
      .join('')
    return `<svg class="icon" viewBox="0 0 ${rows[0].length} ${rows.length}" fill="${color}" aria-hidden="true">${cells}</svg>`
  }

  root.arcade = { language, setup, say, put, pick, shuffle, icon }
})(globalThis)
