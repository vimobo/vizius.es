// Estelas del viaje de entrada. Solo se dibujan mientras la cámara avanza.
import { AdditiveBlending, BufferAttribute, BufferGeometry, LineSegments, ShaderMaterial } from 'three'
import { COMMON } from '../shaders/common.js'

const COUNT = 1100

const vertexShader = /* glsl */ `
${COMMON}
attribute float aTail;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float head = fract(position.z - uTravel * 1.15);
  float z = min(1.0, head + aTail * uSpeed * 0.11);
  vec2 p = spaceProject(position.xy, z);
  vec3 side = p.x < 0.5 ? CODE_A : MUSIC_A;
  vColor = mix(vec3(0.85, 0.92, 1.0), side, 0.6);
  vAlpha = uSpeed * (1.0 - head) * (1.0 - aTail) * smoothstep(0.0, 0.05, head) * (1.0 - uBuild);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`

const fragmentShader = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  gl_FragColor = vec4(vColor, vAlpha);
}
`

export function createStreaks(uniforms) {
  const position = new Float32Array(COUNT * 6)
  const tail = new Float32Array(COUNT * 2)
  for (let i = 0; i < COUNT; i++) {
    const point = [Math.random() - 0.5, Math.random() - 0.5, Math.random()]
    position.set(point, i * 6)
    position.set(point, i * 6 + 3)
    tail[i * 2 + 1] = 1
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('aTail', new BufferAttribute(tail, 1))

  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    blending: AdditiveBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })

  const lines = new LineSegments(geometry, material)
  lines.frustumCulled = false
  lines.renderOrder = 2

  return {
    objects: [lines],
    setActive(active) {
      lines.visible = active
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
