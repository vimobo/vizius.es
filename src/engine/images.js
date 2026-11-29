// Carga la imagen de fondo y anima su aparición, sus cambios y su desvanecimiento.
// En memoria solo quedan la actual, la que entra y, como mucho, una en espera.
import {
  DataTexture,
  LinearFilter,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  VideoTexture,
} from 'three'
import { alignGrid, gridFor, presenceFor, videoGain } from './picture.js'

const ASSEMBLE_SECONDS = 1.5
const SWAP_SECONDS = 1.6

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

function blankTexture() {
  const texture = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  texture.needsUpdate = true
  return texture
}

export function createImageUniforms() {
  const blank = blankTexture()
  const uniforms = { uImageAmount: { value: 0 }, uSwap: { value: 0 } }
  for (const slot of ['A', 'B']) {
    uniforms[`uTex${slot}`] = { value: blank }
    uniforms[`uBlur${slot}`] = { value: blank }
    uniforms[`uRect${slot}`] = { value: new Vector4(0, 0, 1, 1) }
    uniforms[`uGrid${slot}`] = { value: new Vector2(1, 1) }
    uniforms[`uWorld${slot}`] = { value: 0 }
    uniforms[`uAspect${slot}`] = { value: 1 }
    uniforms[`uGlare${slot}`] = { value: 0 }
    uniforms[`uCalm${slot}`] = { value: 0 }
    uniforms[`uGain${slot}`] = { value: 1 }
    uniforms[`uDark${slot}`] = { value: new Vector3() }
    uniforms[`uMid${slot}`] = { value: new Vector3() }
    uniforms[`uLight${slot}`] = { value: new Vector3() }
  }
  return uniforms
}

export function createImageController(uniforms, picture) {
  const loader = new TextureLoader()
  const blank = uniforms.uTexA.value
  let seen = -1
  let requested = null
  let current = null
  let incoming = null
  let queued = null
  let dirty = false
  let disposed = false

  function prepare(texture) {
    texture.generateMipmaps = false
    texture.minFilter = LinearFilter
    return texture
  }

  function drop(entry) {
    entry?.points.dispose()
    entry?.blur.dispose()
  }

  function assign(slot, entry) {
    uniforms[`uTex${slot}`].value = entry?.points ?? blank
    uniforms[`uBlur${slot}`].value = entry?.blur ?? blank
    if (!entry) return
    const { image } = entry
    uniforms[`uWorld${slot}`].value = image.world === 'music' ? 1 : 0
    // En un vídeo la reacción a la música es más suave, para poder verlo.
    uniforms[`uCalm${slot}`].value = image.video ? 1 : 0
    // Un vídeo muy oscuro se aclara para que se distinga.
    uniforms[`uGain${slot}`].value = image.video ? videoGain(image.brightness) : 1
    uniforms[`uAspect${slot}`].value = image.aspect
    // Cuánto hay que frenar los blancos: solo en imágenes muy claras.
    uniforms[`uGlare${slot}`].value = Math.min(1, Math.max(0, ((image.brightness ?? 0) - 0.35) / 0.3))
    const [dark, mid, light] = image.palette.map(rgb)
    uniforms[`uDark${slot}`].value.set(...dark)
    uniforms[`uMid${slot}`].value.set(...mid)
    uniforms[`uLight${slot}`].value.set(...light)
  }

  function clear() {
    drop(current)
    drop(incoming)
    drop(queued)
    current = incoming = queued = null
    assign('A', null)
    assign('B', null)
    uniforms.uSwap.value = 0
  }

  function accept(entry) {
    if (!current || uniforms.uImageAmount.value === 0) {
      // No se ve nada todavía: se coloca directamente.
      clear()
      current = entry
      assign('A', entry)
    } else if (incoming) {
      drop(queued)
      queued = entry
    } else {
      incoming = entry
      assign('B', entry)
    }
    dirty = true
  }

  async function request(image) {
    requested = image.slug
    try {
      const [points, blur] = await Promise.all([
        // Un vídeo entrega sus fotogramas según se reproduce.
        image.video ? new VideoTexture(image.video) : loader.loadAsync(image.points),
        loader.loadAsync(image.blur),
      ])
      const entry = { image, points: prepare(points), blur: prepare(blur) }
      // Puede haber llegado tarde: ya se pidió otra o se cerró el motor.
      if (disposed || requested !== image.slug) drop(entry)
      else accept(entry)
    } catch (error) {
      console.warn('No se pudo cargar la imagen', image.slug, error)
    }
  }

  // Encaja la imagen (sin deformarla) en el hueco que marca la interfaz.
  function layout(slot, entry, { count, width, height, pixelRatio }) {
    const { rect } = picture.state
    const { aspect, world } = entry.image
    let w = Math.min(rect.w * width, rect.h * height * aspect)
    let h = w / aspect
    let grid = gridFor(count, width, aspect)
    let left = rect.x * width + (rect.w * width - w) / 2
    let bottom = rect.y * height + (rect.h * height - h) / 2

    if (world === 'code') {
      // Píxeles enteros del dispositivo: la rejilla queda nítida y sin aguas.
      const aligned = alignGrid(grid, w * pixelRatio, aspect)
      const snappedW = (aligned.cell * aligned.cols) / pixelRatio
      const snappedH = (aligned.cell * aligned.rows) / pixelRatio
      left = Math.round((left + (w - snappedW) / 2) * pixelRatio) / pixelRatio
      bottom = Math.round((bottom + (h - snappedH) / 2) * pixelRatio) / pixelRatio
      w = snappedW
      h = snappedH
      grid = aligned
    }

    uniforms[`uRect${slot}`].value.set(left / width, bottom / height, w / width, h / height)
    uniforms[`uGrid${slot}`].value.set(grid.cols, grid.rows)
  }

  return {
    /** Devuelve true si cambió algo que haya que volver a dibujar. */
    update(dt, split, view, instant) {
      const { image } = picture.state

      if (picture.state.version !== seen) {
        seen = picture.state.version
        dirty = true
        if (!image) requested = null
        else if (image.slug !== requested) request(image)
      }

      const before = uniforms.uImageAmount.value
      const goal = image && current ? presenceFor(image.world, split) : 0
      const step = instant ? 1 : dt / ASSEMBLE_SECONDS
      const amount = before + Math.max(-step, Math.min(step, goal - before))
      uniforms.uImageAmount.value = amount

      let swapping = false
      if (incoming) {
        swapping = true
        const swap = instant ? 1 : uniforms.uSwap.value + dt / SWAP_SECONDS
        uniforms.uSwap.value = Math.min(1, swap)
        if (swap >= 1) {
          drop(current)
          current = incoming
          incoming = queued
          queued = null
          assign('A', current)
          assign('B', incoming)
          uniforms.uSwap.value = 0
        }
      }

      if (!image && amount === 0 && current) clear()
      if (current) layout('A', current, view)
      if (incoming) layout('B', incoming, view)

      // Con un vídeo en marcha hay que redibujar aunque nada más cambie.
      const moving = Boolean(image?.video) && !image.video.paused
      const changed = dirty || swapping || moving || amount !== before
      dirty = false
      return changed
    },
    dispose() {
      disposed = true
      clear()
      blank.dispose()
    },
  }
}
