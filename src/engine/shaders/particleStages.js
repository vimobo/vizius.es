// Estados por los que pasa una partícula además de su vida normal en cada mundo:
// el viaje de entrada y la reconstrucción de una imagen.
export const PARTICLE_STAGES = /* glsl */ `
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec4 uRectA;
uniform vec4 uRectB;
uniform vec2 uGridA;
uniform vec2 uGridB;
uniform float uWorldA;
uniform float uWorldB;
uniform float uGlareA;
uniform float uGlareB;
uniform float uCalmA;
uniform float uCalmB;
uniform float uGainA;
uniform float uGainB;
uniform float uSwap;

// Cómo se ve una partícula en pantalla. shape: 0 cuadrada, 1 redonda.
struct Look {
  vec2 pos;
  float size;
  float alpha;
  vec3 color;
  float shape;
};

Look blend(Look a, Look b, float k) {
  return Look(
    mix(a.pos, b.pos, k),
    mix(a.size, b.size, k),
    mix(a.alpha, b.alpha, k),
    mix(a.color, b.color, k),
    mix(a.shape, b.shape, k)
  );
}

// Entrada: de polvo que viaja hacia la cámara a su lugar en el mundo.
Look arrive(Look home) {
  float k = staged(uBuild, fract(aSeed.x * 7.13 + aSeed.y * 3.71));
  if (k >= 1.0) return home;

  float z = fract(aSeed.z - uTravel * (0.6 + aSeed.w * 0.5));
  float depth = 0.08 + z * 0.92;
  Look dust;
  dust.pos = spaceProject(vec2(aSeed.x, fract(aSeed.y * 5.3)) - 0.5, z);
  dust.size = (0.9 + 1.7 / (depth + 0.22)) * uSizeScale;
  // Solo parte de las partículas viaja visible; el resto aparece al ordenarse.
  float near = 1.0 - z;
  dust.alpha = step(aSeed.w, 0.3) * uDust * (0.12 + near * near * 0.75)
    * smoothstep(0.0, 0.07, z) * smoothstep(1.0, 0.9, z);
  vec3 side = dust.pos.x < 0.5 ? CODE_A : MUSIC_A;
  dust.color = mix(vec3(0.86, 0.86, 0.92), side, 0.5 + 0.4 * uBuild);
  dust.shape = 1.0;

  Look result = blend(dust, home, k);
  result.pos = flight(dust.pos, home.pos, k, home.shape);
  result.shape = mix(1.0, home.shape, smoothstep(0.1, 0.55, k));
  return result;
}

// Punto de la rejilla de una imagen: color y posición salen de su píxel.
Look imagePoint(sampler2D map, vec4 rect, vec2 grid, float world, float glare, float calm, float gain) {
  float id = float(gl_VertexID);
  vec2 cell = vec2(mod(id, grid.x), floor((id + 0.5) / grid.x));
  vec2 uv = (cell + 0.5) / grid;
  vec3 texel = texture2D(map, uv).rgb;
  float light = dot(texel, vec3(0.299, 0.587, 0.114));
  float spacing = rect.z * uResolution.x / grid.x;

  Look p;
  p.pos = rect.xy + uv * rect.zw;
  p.color = texel * 1.06;
  p.shape = world;
  if (world > 0.5) {
    // Música: puntos redondos que ondulan, con relieve según el brillo
    // y bordes que se funden con el fondo.
    // beat: cuánto se mueve con la música (en un vídeo, un tercio).
    float beat = 1.0 - calm * 0.66;
    p.pos -= (uPointer - 0.5) * (light - 0.35) * 0.018 * (1.0 - calm);
    p.pos += vec2(
      sin(uTime * 0.9 + uv.y * 11.0),
      cos(uTime * 0.7 + uv.x * 9.0)
    ) * (0.0035 * (1.0 - calm * 0.85) + uMid * 0.014 * beat);
    // Graves: pulso desde el centro y onda que lo recorre.
    vec2 centre = uv - 0.5;
    float ripple = sin(length(centre) * 38.0 - uTime * 9.0);
    p.pos += centre * rect.zw * uBass * (0.09 + 0.05 * ripple * (1.0 - calm)) * beat;
    // Agudos: algunos puntos destellan.
    float spark = step(0.93, fract(aSeed.x * 37.1 + floor(uTime * 8.0) * 0.137))
      * uTreble * (1.0 - calm * 0.8);
    vec2 border = min(uv, 1.0 - uv);
    // En un vídeo los puntos casi no se solapan, para que se distinga la imagen.
    float body = mix(1.35 + light * 0.8, 1.12, calm);
    p.size = spacing * (body + uBass * 0.5 * beat * (1.0 - calm * 0.5) + spark * 3.0);
    float glareCut = 1.0 - 0.22 * smoothstep(0.75, 1.0, light);
    // ...y gana contraste si es claro; si es muy oscuro, en cambio, se aclara.
    float contrast = calm * step(gain, 1.05);
    vec3 tone = mix(texel, clamp((texel - 0.38) * 1.55 + 0.38, 0.0, 1.0), contrast);
    // El azul puro apenas se percibe: se le suma algo de luz.
    float peak = max(texel.r, max(texel.g, texel.b));
    tone = min(vec3(1.0), tone * gain + (gain - 1.0) * peak * vec3(0.22, 0.30, 0.16));
    p.color = tone * (1.06 + uBass * 0.18 * beat + spark * 0.9) * mix(glareCut, 1.0, calm);
    p.alpha = mix(0.7, 0.92, calm) * smoothstep(0.0, mix(0.09, 0.025, calm), min(border.x, border.y));
  } else {
    // Programación: píxeles cuadrados alineados en rejilla, con un píxel de hueco.
    // En imágenes muy claras, los blancos viran a un azul oscuro para no deslumbrar.
    float white = smoothstep(0.78, 0.96, light) * glare;
    p.color = mix(texel * 1.18, texel * vec3(0.09, 0.19, 0.46), white);
    p.size = max(1.0, spacing - 1.0 / uPixelRatio);
    p.alpha = 0.94;
  }
  return p;
}

Look toImage(Look world) {
  float id = float(gl_VertexID);
  float random = fract(aSeed.y * 9.1 + aSeed.w * 4.7);
  bool inA = id < uGridA.x * uGridA.y;
  bool inB = uSwap > 0.0 && id < uGridB.x * uGridB.y;

  // Las que sobran se quedan de ambiente, atenuadas.
  Look ambient = world;
  // Con un vídeo, el ambiente casi desaparece para no taparlo.
  // En pantalla completa pasa a primer plano y late con la música...
  ambient.alpha *= mix(mix(0.22, 0.05, uCalmA), mix(0.6, 0.26, uCalmA), uImmersive);
  if (uImmersive > 0.0) {
    ambient.size *= 1.0 + uImmersive * (uBass * 0.9 + uTreble * 0.5);
    ambient.alpha *= 1.0 + uImmersive * uBass * 0.6;
    // ...adaptándose a los píxeles que tiene cerca: su color y su relieve.
    float near;
    vec3 tone = nearbyColor(uTexA, uRectA, ambient.pos, near) * uGainA;
    if (uSwap > 0.0) {
      float nextNear;
      vec3 next = nearbyColor(uTexB, uRectB, ambient.pos, nextNear) * uGainB;
      tone = mix(tone, next, uSwap);
      near = mix(near, nextNear, uSwap);
    }
    float light = min(1.0, dot(tone, vec3(0.299, 0.587, 0.114)));
    float adapt = uImmersive * uImageAmount;
    // Los claros levantan las ondas y los oscuros las hunden.
    ambient.pos.y += (light - 0.4) * 0.085 * near * adapt;
    vec3 taken = min(vec3(1.0), tone * 1.12 + ambient.color * 0.12);
    ambient.color = mix(ambient.color, taken, adapt * mix(0.55, 0.94, near));
    // Sobre zonas claras se apagan, para fundirse con la imagen en lugar de taparla.
    ambient.alpha *= 1.0 - adapt * near * mix(0.4, 0.85, smoothstep(0.05, 0.6, light));
  }
  Look target = ambient;
  if (inA) target = imagePoint(uTexA, uRectA, uGridA, uWorldA, uGlareA, uCalmA, uGainA);

  if (uSwap > 0.0) {
    Look next = ambient;
    if (inB) next = imagePoint(uTexB, uRectB, uGridB, uWorldB, uGlareB, uCalmB, uGainB);
    float k = staged(uSwap, random);
    vec2 from = target.pos;
    target = blend(target, next, k);
    target.pos = flight(from, next.pos, k, next.shape);
    // Se dispersan antes de recomponerse.
    vec2 scatter = vec2(aSeed.x, aSeed.z) - 0.5;
    if (next.shape < 0.5) scatter *= aSeed.w < 0.5 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    target.pos += scatter * sin(k * 3.14159) * 0.28;
  }

  // Código: se construye por barrido de arriba abajo. Música: en desorden.
  float row = floor(id / uGridA.x) / uGridA.y;
  float scan = clamp((1.0 - row) * 0.85 + random * 0.15, 0.0, 1.0);
  float delay = inA ? mix(scan, random, uWorldA) : random;
  float k = staged(uImageAmount, delay);

  Look result = blend(world, target, k);
  result.pos = flight(world.pos, target.pos, k, target.shape);

  // El ratón o el dedo apartan los puntos, que vuelven al alejarse.
  vec2 delta = (result.pos - uPointer) * vec2(uAspect, 1.0);
  // En música el borde es algo más abierto que en programación.
  float falloff = mix(80.0, 58.0, result.shape);
  if (brushReaches(delta, falloff)) {
    float push = exp(-brushDistance(delta, 1.0 - result.shape) * falloff) * uPointerForce * k;
    vec2 away = delta / sqrt(dot(delta, delta) + 0.0025);
    // En Programación cada píxel se dispersa a su aire: empujados todos en orden, la rejilla
    // se deforma y dibuja alrededor un halo con aguas.
    vec2 stray = fract(aSeed.xz * vec2(57.31, 33.73) + aSeed.wy) * 2.0 - 1.0;
    vec2 scatter = away * (0.2 + fract(aSeed.w * 91.7)) + stray * 0.9;
    // En música giran a un lado y a otro mientras una onda sale del puntero.
    float far = length(delta);
    vec2 whirl = away + vec2(-away.y, away.x) * 0.85 * sin(uTime * 2.1 + far * 18.0);
    vec2 fluid = whirl * (1.6 + 0.5 * sin(far * 42.0 - uTime * 8.0));
    vec2 offset = mix(scatter, fluid, result.shape) / vec2(uAspect, 1.0) * push * 0.06;
    // A saltos de píxel entero: a medio píxel un punto ocupa más y la zona brillaría.
    vec2 pixels = uResolution * uPixelRatio;
    result.pos += mix(floor(offset * pixels + 0.5) / pixels, offset, result.shape);
    result.alpha *= 1.0 - smoothstep(0.0, 0.5, push) * (1.0 - result.shape) * 0.35;
  }
  return result;
}
`
