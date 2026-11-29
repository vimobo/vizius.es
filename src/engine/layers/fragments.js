// Fragmentos que habitan cada mundo: símbolos de código y formas de sonido.
// Cruzan la cámara durante la entrada y después flotan en su lado.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Points,
  ShaderMaterial,
} from 'three'
import { COMMON } from '../shaders/common.js'

const MAX = 64
const CELL = 128
const SYMBOLS = ['</>', '{ }', '=>', '$_', '( );', '[ ]', 'php', 'js']

// Atlas de 4 × 4 dibujado en el navegador: código arriba, sonido abajo.
function drawAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = CELL * 4
  const g = canvas.getContext('2d')
  g.fillStyle = g.strokeStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineCap = 'round'
  g.lineWidth = 5

  SYMBOLS.forEach((symbol, i) => {
    g.font = `700 ${symbol.length > 3 ? 40 : 48}px Consolas, monospace`
    g.fillText(symbol, (i % 4) * CELL + 64, Math.floor(i / 4) * CELL + 64)
  })

  const wave = (amplitude, cycles, offset = 0) => {
    g.beginPath()
    for (let x = 16; x <= 112; x += 2) {
      const u = (x - 16) / 96
      const y = 64 + offset + Math.sin(u * Math.PI * 2 * cycles) * amplitude * Math.sin(u * Math.PI)
      if (x === 16) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.stroke()
  }
  const bars = (heights) => {
    heights.forEach((h, i) => {
      const x = 24 + i * (80 / (heights.length - 1))
      g.beginPath()
      g.moveTo(x, 64 - h)
      g.lineTo(x, 64 + h)
      g.stroke()
    })
  }
  const rings = (radii) => {
    for (const radius of radii) {
      g.beginPath()
      g.arc(64, 64, radius, 0, Math.PI * 2)
      g.stroke()
    }
  }
  const note = () => {
    g.beginPath()
    g.ellipse(48, 88, 17, 13, -0.4, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.moveTo(63, 84)
    g.lineTo(63, 28)
    g.quadraticCurveTo(70, 46, 92, 50)
    g.stroke()
  }

  const shapes = [
    () => bars([10, 24, 40, 18, 32, 14, 8]),
    () => wave(32, 2),
    () => rings([14, 30, 46]),
    note,
    () => bars([6, 14, 22, 36, 46, 36, 22, 14, 6]),
    () => {
      wave(24, 1.5, -10)
      wave(24, 1.5, 12)
    },
    () => rings([40]),
    () => wave(40, 3),
  ]
  shapes.forEach((shape, i) => {
    g.save()
    g.translate((i % 4) * CELL, (2 + Math.floor(i / 4)) * CELL)
    shape()
    g.restore()
  })

  return new CanvasTexture(canvas)
}

const vertexShader = /* glsl */ `
${COMMON}
attribute vec4 aSeed;
varying vec3 vColor;
varying float vAlpha;
varying float vCell;
varying float vAngle;

void main() {
  vec2 home = position.xy;
  float m = smoothstep(uSplit - 0.02, uSplit + 0.02, home.x);

  // Reposo: a saltos en código, flotando en música.
  float clock = uTime * (0.25 + aSeed.z * 0.3) + aSeed.w * 8.0;
  float step_ = floor(clock) + smoothstep(0.0, 0.25, fract(clock));
  vec2 rigid = home + vec2(0.0, (abs(mod(step_, 6.0) - 3.0) - 1.5) * 18.0 / uResolution.y);
  vec2 fluid = home + vec2(
    sin(uTime * 0.17 + aSeed.x * 6.283),
    cos(uTime * 0.13 + aSeed.y * 6.283)
  ) * 0.03;
  vec2 pos = mix(rigid, fluid, m) - (uPointer - 0.5) * (0.01 + position.z * 0.05);

  float size = 18.0 + position.z * position.z * 40.0;
  float alpha = (0.07 + position.z * 0.17) * (1.0 - uImageAmount * 0.85);

  if (uBuild < 1.0) {
    float k = staged(uBuild, aSeed.y);
    float z = fract(aSeed.z - uTravel * (0.45 + aSeed.w * 0.6));
    vec2 space = spaceProject(aSeed.xy - 0.5, z);
    float flying = uDust * (1.0 - z) * 0.6 * smoothstep(0.0, 0.08, z);
    pos = flight(space, pos, k, m);
    size = mix(min(150.0, 12.0 / (z + 0.07)), size, k);
    alpha = mix(flying, alpha, k);
    // En vuelo, cada fragmento es del lado por el que va pasando.
    m = step(uSplit, pos.x);
  }

  vColor = mix(mix(CODE_A, CODE_B, aSeed.x), mix(MUSIC_A, MUSIC_C, aSeed.y), m);
  vAlpha = alpha;
  vCell = m < 0.5 ? floor(aSeed.x * 7.999) : 8.0 + floor(aSeed.y * 7.999);
  vAngle = m * sin(uTime * 0.2 + aSeed.w * 6.283) * 0.6;
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = min(200.0, size * uSizeScale * uPixelRatio);
}
`

const fragmentShader = /* glsl */ `
uniform sampler2D uAtlas;
varying vec3 vColor;
varying float vAlpha;
varying float vCell;
varying float vAngle;

void main() {
  float c = cos(vAngle);
  float s = sin(vAngle);
  vec2 uv = mat2(c, s, -s, c) * (gl_PointCoord - 0.5) + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  float index = floor(vCell + 0.5);
  vec2 cell = vec2(mod(index, 4.0), floor(index / 4.0));
  vec2 atlas = vec2((cell.x + uv.x) / 4.0, 1.0 - (cell.y + uv.y) / 4.0);
  gl_FragColor = vec4(vColor, texture2D(uAtlas, atlas).a * vAlpha);
}
`

export function createFragments(uniforms) {
  const position = new Float32Array(MAX * 3)
  const seed = new Float32Array(MAX * 4)
  for (let i = 0; i < position.length; i++) position[i] = Math.random()
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random()

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('aSeed', new BufferAttribute(seed, 4))

  const atlas = drawAtlas()
  const material = new ShaderMaterial({
    uniforms: { ...uniforms, uAtlas: { value: atlas } },
    vertexShader,
    fragmentShader,
    blending: AdditiveBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })

  const points = new Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = 2

  return {
    objects: [points],
    resize(width) {
      geometry.setDrawRange(0, width < 640 ? 24 : width < 1024 ? 42 : MAX)
    },
    dispose() {
      atlas.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}
