// Filtros de la lista de proyectos. Sin Vue, para poder probarlos.

export const TECH_FILTERS = ['PHP', 'JavaScript', 'Java', 'TypeScript']
export const TYPE_FILTERS = ['client', 'fullstack', 'web', 'game', 'practice']

/** Un filtro a `null` no limita nada. */
export function filterProjects(projects, { tech = null, type = null } = {}) {
  return projects.filter(
    (project) => (!tech || project.stack.includes(tech)) && (!type || project.type === type),
  )
}

/** Cuántos resultados daría cada opción de un filtro, respetando el otro. */
export function facet(projects, filters, key, values) {
  return values.map((value) => ({
    value,
    count: filterProjects(projects, { ...filters, [key]: value }).length,
  }))
}
