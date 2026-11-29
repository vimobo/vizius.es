// Descarga de una canción. Primero se pregunta al servidor si puede darla, para explicar un
// límite alcanzado en lugar de guardar un archivo de error.
import { ref } from 'vue'
import { downloadName } from '../lib/music.js'

const VISIBLE = 6000 // ms que dura el aviso

/** Clave del aviso que se está mostrando: 'limit', 'busy', 'failed' o `null`. */
export const notice = ref(null)
let timer = 0

function tell(reason) {
  clearTimeout(timer)
  notice.value = reason
  timer = setTimeout(() => (notice.value = null), VISIBLE)
}

/** Qué decir según la respuesta del servidor. */
export function reasonFor(status, retryAfter) {
  if (status === 429) return Number(retryAfter) > 120 ? 'limit' : 'busy'
  return status === 503 ? 'busy' : 'failed'
}

export async function download(track) {
  try {
    const check = await fetch(track.download, { method: 'HEAD', cache: 'no-store' })
    // Un alojamiento sin PHP devolvería el código o una página en lugar del audio.
    if (!check.ok || !check.headers.get('content-type')?.startsWith('audio/')) {
      return tell(reasonFor(check.status, check.headers.get('retry-after')))
    }
  } catch {
    return tell('failed')
  }
  notice.value = null
  const link = document.createElement('a')
  link.href = track.download
  link.download = downloadName(track.title)
  document.body.append(link)
  link.click()
  link.remove()
}
