// Fragmentos GLSL compartidos por todas las capas.
export const COMMON = /* glsl */ `
uniform float uTime;
uniform float uSplit;
uniform float uAspect;
uniform float uPixelRatio;
uniform float uEnergy;
uniform float uPointerForce;
uniform float uBrightness;
uniform float uSizeScale;
uniform float uCount;
uniform vec2 uResolution;
uniform vec2 uPointer;

// Animación de entrada (todo vale 1 o 0 cuando ha terminado).
uniform float uDust;
uniform float uTravel;
uniform float uSpeed;
uniform float uBuild;
uniform float uBar;

// Música que está sonando.
uniform float uBass;
uniform float uMid;
uniform float uTreble;

// Presencia de la imagen de fondo.
uniform float uImageAmount;
// Pantalla completa de la música (de 0 a 1).
uniform float uImmersive;

// Programación: azul y un azul casi blanco.
const vec3 CODE_A = vec3(0.13, 0.42, 1.00);
const vec3 CODE_B = vec3(0.62, 0.79, 1.00);
// Música: el rojo del logo (#f04e4c), su tono profundo y uno claro para los brillos.
const vec3 MUSIC_A = vec3(0.941, 0.306, 0.298);
const vec3 MUSIC_B = vec3(0.52, 0.10, 0.095);
const vec3 MUSIC_C = vec3(1.00, 0.60, 0.58);

// Huella del puntero (se calcula en engine/brush.js).
uniform vec2 uBrushSize; // x: música, y: programación
uniform vec2 uBrushBlock; // lados del bloque de programación
uniform vec4 uBrushShape; // ondas de 2 y 3 puntas de la mancha de música
uniform vec2 uBrushShape5;

// Hasta dónde llega la huella, al cuadrado: más lejos no hace falta calcular su forma.
// falloff es lo deprisa que se apaga el efecto.
bool brushReaches(vec2 delta, float falloff) {
  float size = max(uBrushSize.x, uBrushSize.y);
  return dot(delta, delta) < size * size * 20.0 / falloff;
}

// Distancia al puntero al cuadrado, deformada por la huella: se usa como dot(delta, delta).
// Con rigid = 1 (programación) es un bloque rectangular; con 0 (música), una mancha fluida.
float brushDistance(vec2 delta, float rigid) {
  float d2 = dot(delta, delta);
  // Contorno: ondas de 2, 3 y 5 puntas multiplicando vectores, sin trigonometría.
  vec2 n = delta * inversesqrt(d2 + 1e-7);
  vec2 n2 = vec2(n.x * n.x - n.y * n.y, 2.0 * n.x * n.y);
  vec2 n3 = vec2(n2.x * n.x - n2.y * n.y, n2.x * n.y + n2.y * n.x);
  vec2 n5 = vec2(n3.x * n2.x - n3.y * n2.y, n3.x * n2.y + n3.y * n2.x);
  float radius = max(
    0.35,
    1.0 + dot(n2, uBrushShape.xy) + dot(n3, uBrushShape.zw) + dot(n5, uBrushShape5)
  );
  vec2 box = abs(delta) / uBrushBlock;
  float block = max(box.x, box.y);
  float size = mix(uBrushSize.x, uBrushSize.y, rigid);
  return mix(d2 / (radius * radius), block * block * 1.2, rigid) / (size * size);
}

float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Posición en pantalla de un punto que viaja hacia la cámara (z: 1 lejos, 0 cerca).
vec2 spaceProject(vec2 spread, float z) {
  return 0.5 + spread * 0.42 / (0.08 + z * 0.92);
}

// Avance de un elemento cuando cada uno empieza con su propio retraso.
float staged(float progress, float delay) {
  float u = clamp((progress - delay * 0.45) / 0.55, 0.0, 1.0);
  return u * u * (3.0 - 2.0 * u);
}

// Vuelo entre dos puntos: en ángulo recto (código) o en curva (música).
vec2 flight(vec2 from, vec2 to, float k, float fluid) {
  vec2 rigid = vec2(
    mix(from.x, to.x, smoothstep(0.0, 0.62, k)),
    mix(from.y, to.y, smoothstep(0.38, 1.0, k))
  );
  vec2 turn = vec2(from.y - to.y, to.x - from.x);
  vec2 curve = mix(from, to, k) + turn * sin(k * 3.14159) * 0.26;
  return mix(rigid, curve, fluid);
}

// Trayectoria de las tres cintas: la comparten las líneas y las partículas.
float ribbonY(float x, float k, float t) {
  float base = 0.2 + k * 0.3;
  float a = sin(x * (5.0 + k * 1.3) - t * (0.45 + k * 0.09) + k * 2.1);
  float b = sin(x * (11.0 - k) + t * 0.31 + k * 4.7);
  return base + a * 0.085 * (1.0 + uBass * 0.9) + b * 0.035 * (1.0 + uMid * 1.6);
}

vec3 ribbonColor(float k, float x) {
  float wave = 0.5 + 0.5 * sin(x * 5.0 - uTime * 0.35 + k * 2.4);
  if (k < 0.5) return mix(MUSIC_C, MUSIC_A, wave);
  if (k < 1.5) return mix(MUSIC_A, MUSIC_B, wave);
  return mix(MUSIC_B, MUSIC_A, wave * 0.8);
}
`

// Color de la imagen junto a un punto de la pantalla: encima, el de ese píxel; fuera, el del borde
// más próximo. `near` vale 1 sobre la imagen y cae al alejarse.
export const NEARBY = /* glsl */ `
vec3 nearbyColor(sampler2D map, vec4 rect, vec2 pos, out float near) {
  vec2 uv = (pos - rect.xy) / rect.zw;
  vec2 inside = clamp(uv, 0.02, 0.98);
  near = exp(-length((uv - inside) * rect.zw * vec2(uAspect, 1.0)) * 4.0);
  return texture2D(map, inside).rgb;
}
`

// Cuadrado en el lado de programación, disco suave en el de música.
export const POINT_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vMix;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float square = step(max(abs(uv.x), abs(uv.y)), 0.86);
  float disc = smoothstep(1.0, 0.15, length(uv));
  gl_FragColor = vec4(vColor, mix(square, disc, vMix) * vAlpha);
}
`
