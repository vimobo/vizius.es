# Cómo añadir un evento

1. Copia el bloque `{ … }` de `events.template.json`.
2. Pégalo en `events.json`, dentro de los corchetes `[ ]`. Si hay varios, sepáralos con comas.
3. Cambia los datos y borra las líneas opcionales que no uses.

| Campo | Qué es | ¿Obligatorio? |
|---|---|---|
| `slug` | Identificador único, en minúsculas y con guiones | Sí |
| `date` | Fecha, como `2027-03-20` | Sí |
| `endDate` | Último día, si dura varios | No |
| `time` | Hora, como `23:00` | No |
| `title` | Nombre del evento | Sí |
| `venue` | Sala o espacio | No |
| `city` | Ciudad | Sí |
| `host.name` | Quién lo organiza | Sí |
| `host.contact` | `@usuario` de Instagram, correo, teléfono o web | Uno de los dos: contacto o publicación |
| `post` | Publicación del organizador | Uno de los dos: contacto o publicación |
| `tickets` | Dirección de las entradas | No |
| `poster` | Cartel guardado en `media-src/events/` | No |
| `note` | Texto breve en los dos idiomas | No |

- Si pones `poster`, ejecuta `npm run events` para prepararlo.
- Los eventos pasados dejan de mostrarse solos. Sin ninguno próximo, la web indica que no hay eventos programados.
- El contacto queda público en la web: pon solo el que el organizador quiera mostrar.
- `npm test` avisa si falta un dato o un enlace está mal escrito.
