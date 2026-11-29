// Los proyectos que se muestran en la sección Programación.
import list from './projects.json'

// Dentro de su propia ventana de demos, la web no se ofrece otra vez a sí misma.
const embedded = window.self !== window.top

export const projects = embedded ? list.filter((project) => !project.self) : list
