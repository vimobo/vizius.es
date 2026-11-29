// Preparación del gráfico de actividad.

/** Agrupa un número por día en columnas de siete; la primera empieza en lunes. */
export function toWeeks(counts) {
  const weeks = []
  for (let i = 0; i < counts.length; i += 7) weeks.push(counts.slice(i, i + 7))
  return weeks
}

/** Intensidad de 0 a 4. */
export function activityLevel(count) {
  if (count === 0) return 0
  if (count <= 2) return 1
  if (count <= 5) return 2
  if (count <= 9) return 3
  return 4
}
