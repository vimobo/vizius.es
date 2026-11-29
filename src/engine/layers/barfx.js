// Emisión desde la barra: chispas cuadradas a un lado, ondas al otro.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three'
import { COMMON, POINT_FRAGMENT } from '../shaders/common.js'

const COUNT = 520

const vertexShader = /* glsl */ `
${COMMON}
attribute float aSide;
varying vec3 vColor;
varying float vAlpha;
varying float vMix;

void main() {
  float life = fract(uTime * (0.3 + position.z * 0.7) + position.x);
  float reach = 0.018 + 0.045 * position.z + uEnergy * 0.15;
  float y = position.y;
  float x;
  float size;

  if (aSide < 0.0) {
    y = floor(y * uResolution.y / 12.0) * 12.0 / uResolution.y;
    x = uSplit - floor(life * 7.0) / 7.0 * reach;
    size = 2.0 + position.z * 3.0;
    vColor = mix(CODE_A, CODE_B, position.x);
    vMix = 0.0;
  } else {
    y += sin(life * 9.0 + position.x * 20.0 + uTime * 2.0) * 0.022 * life;
    x = uSplit + life * reach;
    size = 3.0 + position.z * 6.0;
    vColor = mix(MUSIC_A, MUSIC_C, position.x);
    vMix = 1.0;
  }

  float visible = smoothstep(0.0, 0.05, uSplit) * (1.0 - smoothstep(0.95, 1.0, uSplit));
  vAlpha = (1.0 - life) * (0.35 + uEnergy * 0.65) * visible * uBar * (1.0 - uImageAmount);
  gl_Position = vec4(vec2(x, y) * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = size * uPixelRatio * uSizeScale;
}
`

export function createBarFx(uniforms) {
  const position = new Float32Array(COUNT * 3)
  const side = new Float32Array(COUNT)
  for (let i = 0; i < position.length; i++) position[i] = Math.random()
  for (let i = 0; i < COUNT; i++) side[i] = i % 2 ? 1 : -1

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('aSide', new BufferAttribute(side, 1))

  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: POINT_FRAGMENT,
    blending: AdditiveBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })

  const points = new Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = 3

  return {
    objects: [points],
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
