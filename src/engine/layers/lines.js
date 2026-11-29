// Líneas: circuitos ortogonales (programación) y cintas de seda (música).
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  LineSegments,
  Points,
  ShaderMaterial,
} from 'three'
import { COMMON, NEARBY } from '../shaders/common.js'

const CELL = 24 // coincide con la rejilla del fondo

const circuitVertex = /* glsl */ `
${COMMON}
attribute float aDist;
attribute float aSeed;
varying float vDist;
varying float vSeed;
varying float vX;

void main() {
  vec2 p = position.xy - (uPointer - 0.5) * 0.008;
  vDist = aDist;
  vSeed = aSeed;
  vX = p.x;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 7.0 * uPixelRatio;
}
`

const circuitFragment = /* glsl */ `
${COMMON}
varying float vDist;
varying float vSeed;
varying float vX;
uniform float uNode;

void main() {
  float visible = 1.0 - smoothstep(uSplit - 0.02, uSplit, vX);
  if (visible <= 0.0) discard;
  float phase = fract(vDist / 34.0 - uTime * (0.2 + vSeed * 0.28) + vSeed * 7.0);
  float pulse = smoothstep(0.7, 1.0, phase);
  float alpha = 0.13 + pulse * pulse * 0.82;
  if (uNode > 0.5) {
    // Nodo: cuadrado hueco.
    vec2 uv = abs(gl_PointCoord * 2.0 - 1.0);
    alpha = step(0.5, max(uv.x, uv.y)) * (0.22 + pulse * 0.6);
  }
  if (uBuild < 1.0) {
    // En la entrada cada pista se dibuja desde su origen, con la punta encendida.
    float front = uBuild * 62.0 - vSeed * 16.0;
    alpha = step(vDist, front) * (alpha + smoothstep(5.0, 0.0, front - vDist) * 0.6);
  }
  vec3 color = vSeed > 0.62 ? CODE_B : CODE_A;
  gl_FragColor = vec4(color, alpha * visible * (1.0 - uImageAmount * 0.8));
}
`

const silkVertex = /* glsl */ `
${COMMON}
${NEARBY}
uniform sampler2D uTexA;
uniform vec4 uRectA;
uniform float uGainA;
varying vec4 vTaken; // color tomado de la imagen y cuánto pesa
varying float vOver;
varying float vX;
varying float vStrand;
varying float vRibbon;

void main() {
  float x = position.x;
  float k = position.y;
  float j = position.z;
  float spread = (0.012 + 0.085 * abs(sin(x * 4.2 - uTime * 0.37 + k * 1.9))) * (1.0 + uMid * 0.8);
  float twist = sin(x * 9.0 - uTime * 0.8 + j * 2.4 + k);
  float y = ribbonY(x, k, uTime) + j * spread + twist * 0.016 * j;

  vec2 delta = vec2((x - uPointer.x) * uAspect, y - uPointer.y);
  float push = exp(-brushDistance(delta, 0.0) * 20.0) * uPointerForce;
  // Las cintas se apartan y vibran con una onda que sale del puntero.
  y += (delta.y * 0.32 + 0.002 * sin(length(delta) * 28.0 - uTime * 5.5)) * push;

  vTaken = vec4(0.0);
  vOver = 0.0;
  float adapt = uImmersive * uImageAmount;
  if (adapt > 0.0) {
    float near;
    vec3 tone = nearbyColor(uTexA, uRectA, vec2(x, y), near) * uGainA;
    float light = min(1.0, dot(tone, vec3(0.299, 0.587, 0.114)));
    y += (light - 0.4) * 0.085 * near * adapt;
    vTaken = vec4(min(vec3(1.0), tone * 1.12), adapt * mix(0.55, 0.9, near));
    vOver = adapt * near * mix(0.45, 1.0, smoothstep(0.05, 0.6, light));
  }

  vX = x;
  vStrand = j;
  vRibbon = k;
  gl_Position = vec4(vec2(x, y) * 2.0 - 1.0, 0.0, 1.0);
}
`

const silkFragment = /* glsl */ `
${COMMON}
uniform float uCalmA;
varying vec4 vTaken;
varying float vOver;
varying float vX;
varying float vStrand;
varying float vRibbon;

void main() {
  float visible = smoothstep(uSplit, uSplit + 0.02, vX);
  if (visible <= 0.0) discard;
  float crest = 0.5 + 0.5 * sin(vX * 6.0 - uTime * 1.5 + vStrand * 3.0 + vRibbon);
  crest *= crest * crest;
  float alpha = 0.055 + (1.0 - abs(vStrand)) * 0.13 + crest * crest * 0.32;
  if (uBuild < 1.0) {
    // En la entrada la seda se despliega desde el borde derecho.
    float front = 1.05 - uBuild * 1.25 + vRibbon * 0.06;
    visible *= smoothstep(front - 0.06, front + 0.06, vX);
  }
  vec3 own = ribbonColor(floor(vRibbon + 0.5), vX);
  gl_FragColor = vec4(
    mix(own, vTaken.rgb + own * 0.14, vTaken.a),
    alpha * visible * (1.0 - uImageAmount * mix(0.85 + 0.13 * uCalmA, 0.3 + 0.5 * uCalmA, uImmersive))
      * (1.0 - vOver * 0.7)
  );
}
`

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

function buildCircuits(width, height) {
  const cols = Math.max(4, Math.floor(width / CELL))
  const rows = Math.max(4, Math.floor(height / CELL))
  const count = Math.round(Math.min(110, Math.max(24, (width * height) / 17000)))
  const lines = { position: [], dist: [], seed: [] }
  const nodes = { position: [], dist: [], seed: [] }

  const push = (target, x, y, dist, seed) => {
    target.position.push((x * CELL) / width, (y * CELL) / height, 0)
    target.dist.push(dist)
    target.seed.push(seed)
  }

  for (let i = 0; i < count; i++) {
    const seed = Math.random()
    let x = randomInt(0, cols)
    let y = randomInt(0, rows)
    let horizontal = Math.random() < 0.6
    let dist = 0
    push(nodes, x, y, dist, seed)

    const segments = randomInt(3, 6)
    for (let s = 0; s < segments; s++) {
      const length = randomInt(2, horizontal ? 9 : 5) * (Math.random() < 0.5 ? -1 : 1)
      const limit = horizontal ? cols : rows
      const from = horizontal ? x : y
      const to = Math.min(limit, Math.max(0, from + length))
      const nextX = horizontal ? to : x
      const nextY = horizontal ? y : to
      push(lines, x, y, dist, seed)
      dist += Math.abs(to - from)
      push(lines, nextX, nextY, dist, seed)
      x = nextX
      y = nextY
      horizontal = !horizontal
    }
    push(nodes, x, y, dist, seed)
  }
  return { lines, nodes }
}

function fill(geometry, data) {
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(data.position), 3))
  geometry.setAttribute('aDist', new BufferAttribute(new Float32Array(data.dist), 1))
  geometry.setAttribute('aSeed', new BufferAttribute(new Float32Array(data.seed), 1))
}

function buildSilk(strands = 11, segments = 180) {
  const position = []
  for (let k = 0; k < 3; k++) {
    for (let s = 0; s < strands; s++) {
      const j = (s / (strands - 1)) * 2 - 1
      for (let i = 0; i < segments; i++) {
        position.push(i / segments, k, j, (i + 1) / segments, k, j)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  return geometry
}

export function createLines(uniforms) {
  const material = (vertexShader, fragmentShader, extra = {}) =>
    new ShaderMaterial({
      uniforms: { ...uniforms, ...extra },
      vertexShader,
      fragmentShader,
      blending: AdditiveBlending,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })

  const traceMaterial = material(circuitVertex, circuitFragment, { uNode: { value: 0 } })
  const nodeMaterial = material(circuitVertex, circuitFragment, { uNode: { value: 1 } })
  const silkMaterial = material(silkVertex, silkFragment)
  const silkGeometry = buildSilk()

  const traces = new LineSegments(new BufferGeometry(), traceMaterial)
  const nodes = new Points(new BufferGeometry(), nodeMaterial)
  const silk = new LineSegments(silkGeometry, silkMaterial)
  const objects = [traces, nodes, silk]
  for (const object of objects) {
    object.frustumCulled = false
    object.renderOrder = 1
  }

  let builtWidth = 0
  let builtHeight = 0

  return {
    objects,
    resize(width, height) {
      // La barra de direcciones del móvil cambia el alto: no regeneramos por eso.
      if (width === builtWidth && Math.abs(height - builtHeight) < builtHeight * 0.2) return
      builtWidth = width
      builtHeight = height
      const data = buildCircuits(width, height)
      for (const [object, source] of [
        [traces, data.lines],
        [nodes, data.nodes],
      ]) {
        object.geometry.dispose()
        object.geometry = new BufferGeometry()
        fill(object.geometry, source)
      }
    },
    dispose() {
      traces.geometry.dispose()
      nodes.geometry.dispose()
      silkGeometry.dispose()
      traceMaterial.dispose()
      nodeMaterial.dispose()
      silkMaterial.dispose()
    },
  }
}
