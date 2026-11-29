import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial } from 'three'
import { COMMON } from '../shaders/common.js'

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const fragmentShader = /* glsl */ `
${COMMON}
varying vec2 vUv;

uniform sampler2D uBlurA;
uniform sampler2D uBlurB;
uniform float uSwap;
uniform float uCalmA;
uniform float uCalmB;
uniform float uAspectA;
uniform float uAspectB;
uniform vec3 uDarkA;
uniform vec3 uMidA;
uniform vec3 uLightA;
uniform vec3 uDarkB;
uniform vec3 uMidB;
uniform vec3 uLightB;

// Capa base de una imagen: desenfocada, filtrada con su paleta y oscurecida.
vec3 imageBase(sampler2D map, float aspect, vec3 dark, vec3 mid, vec3 light, float calm) {
  float bass = uBass * (1.0 - calm * 0.7) * (1.0 + uImmersive * 0.9);
  float dim = 1.0 - calm * 0.65; // tras un vídeo, fondo más oscuro
  vec2 uv = vUv - 0.5;
  float ratio = uAspect / aspect; // cubre toda la pantalla sin deformar
  if (ratio > 1.0) uv.y /= ratio;
  else uv.x *= ratio;
  vec3 color = texture2D(map, uv * (0.92 - bass * 0.07) + 0.5).rgb;
  float l = dot(color, vec3(0.299, 0.587, 0.114));
  vec3 graded = l < 0.5 ? mix(dark, mid, l * 2.0) : mix(mid, light, l * 2.0 - 1.0);
  vec3 base = mix(color, graded, 0.7) * 0.34;
  // Una imagen muy clara no puede dejar toda la pantalla gris.
  float brightness = dot(base, vec3(0.299, 0.587, 0.114));
  return base * min(1.0, 0.11 / max(brightness, 0.001)) * (1.0 + bass * 0.4) * dim;
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float gridLine(vec2 px, float spacing) {
  vec2 d = abs(fract(px / spacing + 0.5) - 0.5) * spacing;
  return 1.0 - smoothstep(0.0, 1.0, min(d.x, d.y));
}

vec3 codeSpace(vec2 uv) {
  vec2 px = uv * uResolution - (uPointer - 0.5) * 10.0;
  float glow = smoothstep(1.1, 0.0, length((uv - vec2(0.18, 0.72)) * vec2(uAspect, 1.0)));
  vec3 color = mix(vec3(0.002, 0.003, 0.010), vec3(0.004, 0.018, 0.068), glow);
  color += CODE_A * (gridLine(px, 24.0) * 0.016 + gridLine(px, 96.0) * 0.042);

  // Suelo en perspectiva que avanza a saltos.
  float depth = 0.3 - uv.y;
  float z = 0.13 / (max(depth, 0.0) + 0.004);
  float clock = uTime * 1.6;
  float advance = floor(clock) + smoothstep(0.0, 0.45, fract(clock));
  vec2 g = vec2((uv.x - 0.25) * uAspect * z * 2.2, z * 2.2 + advance * 0.5);
  vec2 width = fwidth(g) * 1.3 + 0.0001;
  vec2 lines = 1.0 - smoothstep(vec2(0.0), width, abs(fract(g + 0.5) - 0.5));
  color += CODE_B * max(lines.x, lines.y) * smoothstep(0.0, 0.24, depth) * 0.15;

  // Barrido de escaneo.
  color += CODE_A * 0.022 * smoothstep(0.035, 0.0, abs(uv.y - fract(uTime * 0.07)));
  return color;
}

vec3 musicSpace(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0) * 2.2 + (uPointer - 0.5) * 0.14;
  float t = uTime * 0.06;
  p += 0.45 * vec2(sin(p.y * 1.7 + t * 5.0), cos(p.x * 1.5 - t * 4.0));
  float n = noise(p + t) * 0.6 + noise(p * 2.1 - t * 1.3) * 0.3 + noise(p * 4.3 + t) * 0.1;

  vec3 color = vec3(0.015, 0.003, 0.003);
  color = mix(color, vec3(0.125, 0.027, 0.026), smoothstep(0.35, 0.78, n));
  float crest = smoothstep(0.52, 0.95, n);
  color += MUSIC_A * crest * crest * 0.16;
  color += MUSIC_B * smoothstep(0.65, 0.0, length((uv - vec2(0.86, 0.16)) * vec2(uAspect, 1.0))) * 0.14;
  return color;
}

void main() {
  bool codeSide = vUv.x < uSplit;
  vec3 color = codeSide ? codeSpace(vUv) : musicSpace(vUv);

  if (uBuild < 1.0) {
    // Entrada: el código se levanta por bloques y la música florece desde su centro.
    float shown;
    if (codeSide) {
      vec2 block = floor(vUv * uResolution / 96.0);
      float when = hash21(block) * 0.75 + abs(vUv.y - 0.5) * 0.4;
      shown = smoothstep(when - 0.04, when, uBuild * 1.12 - 0.05);
    } else {
      float radius = length((vUv - vec2(0.76, 0.5)) * vec2(uAspect, 1.0));
      shown = smoothstep(radius - 0.35, radius + 0.1, uBuild * 2.1 - 0.35);
    }
    color *= mix(0.14 * uDust, 1.0, shown);
  }

  if (uImageAmount > 0.0) {
    vec3 base = imageBase(uBlurA, uAspectA, uDarkA, uMidA, uLightA, uCalmA);
    if (uSwap > 0.0) {
      base = mix(base, imageBase(uBlurB, uAspectB, uDarkB, uMidB, uLightB, uCalmB), uSwap);
    }
    color = mix(color, base, uImageAmount * 0.94);
  }

  // Resplandor junto a la barra, más intenso al moverla.
  float distancePx = (vUv.x - uSplit) * uResolution.x;
  float visible = smoothstep(0.0, 0.05, uSplit) * (1.0 - smoothstep(0.95, 1.0, uSplit));
  // En la entrada crece desde el centro hacia arriba y abajo.
  visible *= 1.0 - smoothstep(uBar * 0.62 - 0.12, uBar * 0.62, abs(vUv.y - 0.5));
  float edge = exp(-abs(distancePx) / (24.0 + uEnergy * 90.0)) * visible;
  color += (distancePx < 0.0 ? CODE_A : MUSIC_A) * edge * (0.2 + uEnergy * 0.22);

  vec2 centered = vUv - 0.5;
  color *= 1.0 - dot(centered, centered) * 0.6;
  color += (hash21(gl_FragCoord.xy) - 0.5) / 255.0; // evita bandas en los degradados
  gl_FragColor = vec4(color, 1.0);
}
`

export function createBackdrop(uniforms) {
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  )
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 0

  return {
    objects: [mesh],
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
