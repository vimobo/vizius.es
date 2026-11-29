// Un solo sistema de partículas. Cada una cambia de comportamiento al cruzar la barra.
// Todo el movimiento se calcula en la GPU.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three'
import { COMMON, NEARBY, POINT_FRAGMENT } from '../shaders/common.js'
import { PARTICLE_STAGES } from '../shaders/particleStages.js'

export const MAX_PARTICLES = 144000 // 80.000 en la web y casi el doble en pantalla completa

const vertexShader = /* glsl */ `
${COMMON}
attribute vec4 aSeed;
varying vec3 vColor;
varying float vAlpha;
varying float vMix;
${NEARBY}
${PARTICLE_STAGES}
struct Particle {
  vec2 pos;
  float size;
  float alpha;
  vec3 color;
  float depth;
};

// Varias partículas caen en la misma celda: se dibujan como mucho unas tres y se
// reparten el brillo, para que la rejilla se vea igual en cualquier pantalla.
float stacked(float target, float perCell) {
  float stack = max(1.0, perCell);
  float keep = step(aSeed.w, 3.0 / stack);
  return keep * target / (min(stack, 3.0) * uBrightness);
}

// Programación: rejillas, texto y paquetes de datos que se mueven a saltos.
Particle codeParticle() {
  vec2 base = position.xy;
  float layer = position.z;
  Particle p;

  if (layer < 0.3) {
    // Mapa de memoria que parpadea por bloques.
    vec2 cells = floor(uResolution / 16.0);
    vec2 cell = floor(base * cells);
    vec2 block = floor(cell / vec2(8.0, 5.0));
    float tick = floor(uTime * 1.2 + hash21(block) * 7.0);
    float lit = step(0.84, hash21(block + mod(tick, 97.0) * 0.37));
    p.pos = (cell + 0.5) / cells;
    p.size = 1.6 + lit * 2.2;
    p.alpha = stacked(0.07 + lit * 0.36, uCount * 0.3 / (cells.x * cells.y));
    p.color = mix(CODE_A * 0.75, CODE_B, lit * aSeed.x);
    p.depth = 0.3;
  } else if (layer < 0.87) {
    // Líneas de código con sangría que suben fila a fila.
    vec2 cells = floor(uResolution / vec2(8.0, 20.0));
    vec2 cell = floor(base * cells);
    float pane = floor(cell.x / 38.0);
    float column = cell.x - pane * 38.0;
    vec2 id = vec2(pane * 17.0, cell.y);
    float indent = 2.0 + floor(hash21(id + 3.1) * 4.0) * 3.0;
    float len = 5.0 + floor(hash21(id + 7.7) * 24.0);
    float written = step(0.3, hash21(id + 1.9));
    float inside = step(indent, column) * step(column, indent + len);
    float letter = step(0.17, hash21(vec2(column, cell.y + pane * 91.0)));
    float token = hash21(vec2(floor(column / 6.0), cell.y + pane * 13.0));

    float clock = uTime * 0.8;
    float shift = floor(clock) + smoothstep(0.0, 0.35, fract(clock));
    p.pos = vec2((cell.x + 0.5) / cells.x, fract((cell.y + 0.5 + shift) / cells.y));
    float visible = inside * letter * written;
    float target = visible * (0.34 + 0.34 * hash21(vec2(pane, 4.0)));
    p.size = 5.0;
    p.alpha = stacked(target, uCount * 0.57 / (cells.x * cells.y));
    p.color = token < 0.55 ? CODE_A : (token < 0.85 ? CODE_B : vec3(0.93, 0.95, 1.0));
    p.depth = 0.7;
  } else {
    // Paquetes de datos: cada uno arrastra una estela por un recorrido en escalera.
    float total = max(24.0, floor(uResolution.x * uResolution.y / 9000.0));
    vec2 key = vec2(floor(aSeed.x * total), 11.0);
    vec2 cells = floor(uResolution / 24.0);
    vec2 start = floor(vec2(hash21(key), hash21(key + 5.3)) * cells);
    vec2 dir = sign(vec2(hash21(key + 9.1), hash21(key + 2.7)) - 0.5);
    float speed = 0.7 + hash21(key + 4.4) * 1.3;
    float tail = aSeed.y;
    float clock = (uTime - tail * 0.9) * speed + hash21(key + 8.8) * 40.0;
    float n = floor(clock);
    float e = smoothstep(0.0, 0.7, fract(clock));
    float even = 1.0 - mod(n, 2.0);
    vec2 walk = vec2(
      floor((n + 1.0) * 0.5) + even * e,
      floor(n * 0.5) + (1.0 - even) * e
    );
    float head = step(tail, 0.04);
    p.pos = fract((start + 0.5 + dir * walk * 3.0) / cells);
    p.size = mix(2.4, 6.5, head);
    p.alpha = mix((1.0 - tail) * (1.0 - tail) * 0.34, 0.6, head);
    // Pueden alejarse de su origen: nunca se dibujan en el lado de la música.
    p.alpha *= 1.0 - smoothstep(uSplit - 0.02, uSplit, p.pos.x);
    p.color = head > 0.5 ? vec3(0.95, 0.97, 1.0) : mix(CODE_A, CODE_B, step(0.6, hash21(key + 6.2)));
    p.depth = 1.2;
  }
  return p;
}

// Música: cintas ondulantes, polvo en remolino y halos.
Particle musicParticle() {
  vec2 base = position.xy;
  float layer = position.z;
  Particle p;

  if (layer < 0.8) {
    float k = floor(aSeed.x * 3.0);
    float x = base.x + sin(uTime * 0.25 + aSeed.y * 6.283) * 0.025;
    float g = (aSeed.z + aSeed.w + fract(aSeed.y * 13.7) - 1.5) / 1.5;
    float width = 0.022 + 0.075 * (0.5 + 0.5 * sin(x * 7.0 - uTime * 0.6 + k * 2.0));
    float swirl = sin(x * 18.0 - uTime * 1.4 + g * 3.5 + k);
    float core = 1.0 - abs(g);
    float spark = step(0.988, fract(aSeed.y * 91.3));
    p.pos = vec2(x, ribbonY(x, k, uTime) + g * width + swirl * 0.011);
    p.size = (1.7 + core * 2.0 + spark * 5.0) * (1.0 + uTreble * 0.9 + uBass * 0.35);
    p.alpha = 0.07 + core * core * 0.36 + spark * 0.3;
    p.color = ribbonColor(k, x);
    p.depth = 0.5 + k * 0.3;
  } else if (layer < 0.986) {
    float t = uTime * 0.08;
    vec2 q = base;
    q += vec2(
      sin(base.y * 7.0 + t * 3.0 + aSeed.x * 6.283),
      cos(base.x * 6.0 - t * 2.0 + aSeed.y * 6.283)
    ) * 0.032;
    q.y = fract(q.y + t * (0.1 + aSeed.z * 0.35));
    float twinkle = 0.5 + 0.5 * sin(uTime * (0.8 + aSeed.w * 2.0) + aSeed.x * 30.0);
    p.pos = q;
    p.size = 1.5 + aSeed.w * 3.0;
    p.alpha = 0.07 + twinkle * 0.24;
    p.color = mix(MUSIC_B, MUSIC_A, aSeed.z);
    p.depth = 0.9;
  } else {
    p.pos = base + vec2(
      sin(uTime * 0.12 + aSeed.x * 6.283),
      cos(uTime * 0.1 + aSeed.y * 6.283)
    ) * 0.035;
    p.size = 12.0 + aSeed.z * 30.0;
    p.alpha = 0.03 + aSeed.w * 0.045;
    p.color = mix(MUSIC_C, MUSIC_A, aSeed.x);
    p.depth = 1.4;
  }
  return p;
}

void main() {
  // La franja de transición se ensancha al mover la barra deprisa.
  float band = 0.03 + uEnergy * 0.055;
  float edge = uSplit * (1.0 + 2.0 * band) - band;
  float m = smoothstep(edge - band, edge + band, position.x);

  Particle p;
  if (m <= 0.0) {
    p = codeParticle();
  } else if (m >= 1.0) {
    p = musicParticle();
  } else {
    Particle a = codeParticle();
    Particle b = musicParticle();
    // Los paquetes de datos están lejos de su origen: no deben cruzar la pantalla.
    if (position.z >= 0.87) a.pos = b.pos;
    float burst = sin(m * 3.14159);
    p.pos = mix(a.pos, b.pos, m);
    p.pos.y += burst * (aSeed.y - 0.5) * (0.05 + uEnergy * 0.16);
    p.size = mix(a.size, b.size, m);
    p.alpha = mix(a.alpha, b.alpha, m) + burst * 0.22;
    p.color = mix(a.color, b.color, m);
    p.depth = mix(a.depth, b.depth, m);
  }

  // Paralaje y reacción al puntero.
  p.pos -= (uPointer - 0.5) * p.depth * 0.016;
  vec2 delta = (p.pos - uPointer) * vec2(uAspect, 1.0);
  // Fuera del alcance de la huella no se calcula su forma.
  float push = brushReaches(delta, 34.0)
    ? exp(-brushDistance(delta, 1.0 - m) * 34.0) * uPointerForce
    : 0.0;
  // Cerca del centro el empuje se suaviza: no queda un agujero de borde duro.
  vec2 radial = delta / sqrt(dot(delta, delta) + 0.004) / vec2(uAspect, 1.0);
  vec2 blocky = floor(radial * push * 0.075 * uResolution / 8.0 + 0.5) * 8.0 / uResolution;
  // Música: remolino con ondas que salen del puntero.
  float wave = sin(length(delta) * 28.0 - uTime * 5.5);
  vec2 swirl = (vec2(-delta.y, delta.x) * (0.42 + 0.08 * wave) + delta * (0.16 + 0.06 * wave))
    / vec2(uAspect, 1.0) * push;
  p.pos += mix(blocky, swirl, m);
  // En programación los bloques apartados se apagan: amontonados formarían un halo de luz.
  p.alpha *= 1.0 - push * (1.0 - m) * 0.8;

  Look look = Look(p.pos, p.size * uSizeScale, p.alpha * uBrightness, p.color, m);
  if (uBuild < 1.0) look = arrive(look);
  if (uImageAmount > 0.0) look = toImage(look);

  vColor = look.color;
  vAlpha = look.alpha;
  vMix = look.shape;
  gl_Position = look.alpha > 0.001
    ? vec4(look.pos * 2.0 - 1.0, 0.0, 1.0)
    : vec4(2.0, 2.0, 0.0, 1.0);
  gl_PointSize = look.size * uPixelRatio;
}
`

export function createParticles(uniforms) {
  const position = new Float32Array(MAX_PARTICLES * 3)
  const seed = new Float32Array(MAX_PARTICLES * 4)
  // Orden aleatorio: reducir el número dibujado aclara toda la pantalla por igual.
  for (let i = 0; i < position.length; i++) position[i] = Math.random()
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random()

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('aSeed', new BufferAttribute(seed, 4))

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
  points.renderOrder = 2

  return {
    objects: [points],
    setCount(count) {
      geometry.setDrawRange(0, Math.min(count, MAX_PARTICLES))
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
