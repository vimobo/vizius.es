// La «cama» sonora de la entrada, hecha solo con ruido blanco: dos capas que siguen la línea de
// tiempo del viaje (la misma que mueve las partículas). Sin DOM ni Web Audio: solo calcula números.
// Los golpes puntuales (nombre, barra, textos) son recetas: `stinger1` a `stinger3` y `resolve`;
// y cada grano de polvo es la receta `dust`.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** Corte (Hz) del soplo de aire al empezar y al llegar: se abre unas cuatro octavas. */
export const AIR_FROM = 300
export const AIR_TO = 6500

/**
 * `tl` es lo que devuelve `timeline(time)` de engine/intro.js:
 * { dust, travel, speed, build, bar }.
 *  - Aire: ruido blanco con un paso bajo suave y sin resonancia (así no «silba»). Se abre con el
 *    viaje, como un soplo que pasa, y se apaga cuando aparece la barra.
 *  - Polvo: granos sueltos de ruido, de unos pocos por segundo al principio a una lluvia en lo más
 *    rápido del viaje, que se aclara hasta quedarse en silencio.
 */
export function bedAt(tl) {
  const journey = clamp(tl.travel / 2.4, 0, 1)
  const fade = 1 - tl.bar
  return {
    air: {
      gain: (0.02 * tl.dust + 0.1 * tl.speed) * fade,
      freq: AIR_FROM * (AIR_TO / AIR_FROM) ** journey,
    },
    dust: {
      rate: (3 * tl.dust + 26 * tl.speed) * fade, // granos por segundo
      level: 0.3 + 0.7 * tl.speed, // fuerza de cada grano, de 0 a 1
    },
  }
}
