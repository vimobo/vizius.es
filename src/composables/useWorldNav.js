import { useRoute, useRouter } from 'vue-router'
import { split } from '../engine/stage.js'

const REST = { home: 0.5, code: 1, music: 0 }

// Posición pedida por la barra antes de cambiar de ruta.
let pending = null

export function restFor(name) {
  const rest = pending?.name === name ? pending.rest : (REST[name] ?? 0.5)
  pending = null
  return rest
}

export function useWorldNav() {
  const route = useRoute()
  const router = useRouter()

  return {
    route,
    go(world, rest = REST[world]) {
      split.settle(rest)
      if (route.name !== world) {
        pending = { name: world, rest }
        router.push({ name: world })
      }
    },
  }
}
