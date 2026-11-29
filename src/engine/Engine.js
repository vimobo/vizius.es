import { Camera, Scene, Vector2, Vector4, WebGLRenderer } from 'three'
import { createBrush } from './brush.js'
import { createImageController, createImageUniforms } from './images.js'
import { timeline } from './intro.js'
import { createBackdrop } from './layers/backdrop.js'
import { createBarFx } from './layers/barfx.js'
import { createFragments } from './layers/fragments.js'
import { createLines } from './layers/lines.js'
import { createParticles } from './layers/particles.js'
import { createStreaks } from './layers/streaks.js'
import { particleCount } from './picture.js'
import { createQuality } from './quality.js'

const STILL_TIME = 12 // instante mostrado cuando se pide menos movimiento

const particlesFor = (width) => (width < 640 ? 20000 : width < 1024 ? 40000 : 80000)
const approach = (current, target, rate, dt) =>
  current + (target - current) * Math.min(1, rate * dt)

export class Engine {
  constructor(canvas, { split, pointer, stats, intro, picture, audio, immersive, reducedMotion }) {
    this.audio = audio
    this.immersive = immersive
    this.immersed = false
    this.canvas = canvas
    this.split = split
    this.pointer = pointer
    this.stats = stats
    this.intro = intro
    this.reducedMotion = reducedMotion
    this.view = { count: 0, width: 1, height: 1, pixelRatio: 1 }

    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    })
    this.scene = new Scene()
    this.camera = new Camera()

    this.uniforms = {
      uTime: { value: reducedMotion ? STILL_TIME : 0 },
      uSplit: { value: split.state.value },
      uAspect: { value: 1 },
      uPixelRatio: { value: 1 },
      uEnergy: { value: 0 },
      uPointerForce: { value: 0 },
      uBrightness: { value: 1 },
      uSizeScale: { value: 1 },
      uCount: { value: 0 },
      uResolution: { value: new Vector2(1, 1) },
      uPointer: { value: new Vector2(0.5, 0.5) },
      uBrushSize: { value: new Vector2(1, 1) },
      uBrushBlock: { value: new Vector2(1, 1) },
      uBrushShape: { value: new Vector4() },
      uBrushShape5: { value: new Vector2() },
      uDust: { value: 1 },
      uTravel: { value: 0 },
      uSpeed: { value: 0 },
      uBuild: { value: 1 },
      uBar: { value: 1 },
      uBass: { value: 0 },
      uMid: { value: 0 },
      uTreble: { value: 0 },
      uImmersive: { value: 0 },
      ...createImageUniforms(),
    }

    this.brush = createBrush()
    this.particles = createParticles(this.uniforms)
    this.lines = createLines(this.uniforms)
    this.fragments = createFragments(this.uniforms)
    this.streaks = createStreaks(this.uniforms)
    this.layers = [
      createBackdrop(this.uniforms),
      this.lines,
      this.fragments,
      this.streaks,
      this.particles,
      createBarFx(this.uniforms),
    ]
    for (const layer of this.layers) this.scene.add(...layer.objects)

    this.images = createImageController(this.uniforms, picture)
    this.quality = createQuality(() => this.resize())
    this.compiled = false
    this.disposed = false
    this.applyIntro()
    this.resize()
  }

  /** Compila los shaders sin bloquear la página y dibuja el primer fotograma. */
  async prepare() {
    await this.renderer.compileAsync(this.scene, this.camera)
    this.compiled = true
    if (!this.disposed) this.render()
  }

  applyIntro() {
    const frame = timeline(this.intro.time)
    const u = this.uniforms
    u.uDust.value = frame.dust
    u.uTravel.value = frame.travel
    u.uSpeed.value = frame.speed
    u.uBuild.value = frame.build
    u.uBar.value = frame.bar
    this.streaks.setActive(frame.speed > 0.01 && frame.build < 1)
  }

  resize() {
    const width = this.canvas.clientWidth || window.innerWidth
    const height = this.canvas.clientHeight || window.innerHeight
    const level = this.quality.current
    const cap = width < 640 ? Math.min(1.5, level.pixelRatio) : level.pixelRatio
    const pixelRatio = Math.min(window.devicePixelRatio || 1, cap)
    const base = Math.round(particlesFor(width) * level.particles)
    const count = particleCount(base, this.immersed)
    this.view = { count, width, height, pixelRatio }

    this.renderer.setPixelRatio(pixelRatio)
    this.renderer.setSize(width, height, false)
    this.particles.setCount(count)
    this.lines.resize(width, height)
    this.fragments.resize(width)

    const u = this.uniforms
    u.uResolution.value.set(width, height)
    u.uAspect.value = width / height
    u.uPixelRatio.value = pixelRatio
    u.uCount.value = count
    u.uSizeScale.value = Math.min(1.2, Math.max(0.85, Math.min(width, height) / 850))
    // Compensa la densidad: menos partículas por píxel, más brillo cada una.
    // Las partículas de más no se atenúan: tienen que notarse.
    const density = base / (width * height)
    u.uBrightness.value = Math.min(1.35, Math.max(0.75, Math.sqrt(0.045 / density)))

    this.stats.particles = count
    this.stats.pixelRatio = pixelRatio
    this.stats.level = this.quality.level
    this.images.update(0, this.split.state.value, this.view, this.reducedMotion)
    this.render()
  }

  frame(dt, raw) {
    const u = this.uniforms
    const { value, velocity } = this.split.state
    if (this.immersive.value !== this.immersed) {
      this.immersed = this.immersive.value
      if (this.reducedMotion) u.uImmersive.value = Number(this.immersed)
      this.resize()
    }
    const imageChanged = this.images.update(dt, value, this.view, this.reducedMotion)

    if (this.reducedMotion) {
      // Solo se vuelve a dibujar si cambia la barra o la imagen.
      if (value === u.uSplit.value && !imageChanged) return
      u.uSplit.value = value
      this.render()
      return
    }

    u.uTime.value += dt
    u.uSplit.value = value
    u.uImmersive.value = approach(u.uImmersive.value, Number(this.immersed), 3, dt)
    const drive = 1 + u.uImmersive.value * 0.35
    u.uBass.value = Math.min(1, this.audio.bass * drive)
    u.uMid.value = Math.min(1, this.audio.mid * drive)
    u.uTreble.value = Math.min(1, this.audio.treble * drive)
    this.applyIntro()

    const energy = Math.min(1, Math.abs(velocity) * 0.8)
    u.uEnergy.value = approach(u.uEnergy.value, energy, energy > u.uEnergy.value ? 14 : 3, dt)

    const brush = this.brush.update(dt, this.pointer, u.uAspect.value)
    u.uBrushSize.value.set(brush.flow.size, brush.block.size)
    u.uBrushBlock.value.fromArray(brush.block.sides)
    u.uBrushShape.value.fromArray(brush.flow.shape, 0)
    u.uBrushShape5.value.fromArray(brush.flow.shape, 4)

    const p = u.uPointer.value
    p.x = approach(p.x, this.pointer.x, 10, dt)
    p.y = approach(p.y, this.pointer.y, 10, dt)
    const force = this.intro.done ? brush.strength : 0
    u.uPointerForce.value = approach(u.uPointerForce.value, force, 4, dt)

    this.render()
    // La entrada no cuenta para decidir la calidad.
    if (this.intro.done) this.quality.sample(raw)
    this.stats.fps = this.quality.fps
  }

  render() {
    if (this.compiled) this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.disposed = true
    this.images.dispose()
    for (const layer of this.layers) layer.dispose()
    this.renderer.dispose()
  }
}
