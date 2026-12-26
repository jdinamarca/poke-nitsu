# Design

## Context

El repositorio está vacío. La motivación está en proposal.md y las reglas en las specs. El diseño depende de cómo entrega los datos TCGdex, comprobado el 2026-12-13:

- TCGdex omite muchos elementos: la lista de PokéCottage tiene 447 (186 internacionales, 167 japoneses y 94 chinos) frente a 207 de TCGdex. A su vez, PokéCottage no separa los idiomas occidentales.
- Las fuentes se contradicen en algunos acabados: `sma-SV41` es "normal" en TCGdex y "Holo" en PokéCottage.
- Los idiomas occidentales comparten el ID de carta (`swsh7-125`). Los asiáticos usan otros IDs, compartidos entre ellos. No hubo IDs comunes entre ambos grupos.
- Buscar por Pokédex 133 omite cartas: `me06-078` y `me06-114` solo aparecieron al buscar por nombre.
- Hay cartas sin edición en inglés (`2018sm-fr-37`, `2019sm-fr-40`, `2013bw-12`).
- Las cartas de Pocket vienen mezcladas y pertenecen a la serie `tcgp`.
- `variants_detailed` distingue tipo, tamaño, subtipo, sello y acabado. Esa combinación no se repitió dentro de ninguna carta de la muestra.
- Los atributos de las variantes vienen traducidos ("reverse" es "reversa" en español), pero `variantId` es igual en todos los idiomas.
- `dexId` no confirma que una carta sea Eevee: falta en cartas reales y aparece en promos de Taiwán que son otro Pokémon.
- Las 4 cartas que TCGdex da como chino simplificado (`SV8a`) son de una expansión en chino tradicional.
- Las variantes fueron idénticas en todos los idiomas de cada carta, señal de que la fuente no las detalla por idioma.

Resultado de la importación real: TCGdex por sí solo dio 174 cartas, 235 variantes y 803 impresiones. Supera la estimación inicial (148, 207 y 756) porque la búsqueda por nombre encontró 22 cartas asiáticas más. Con el CSV, "Cartas distintas" suma 459 (191 internacionales, 174 japonesas y 94 chinas) y "Todos los idiomas", 1050, con todas las diferencias resueltas.

## Goals / Non-Goals

**Goals:**
- Un solo registro de copias del que se deriven ambos master sets.
- Que la app funcione sin TCGdex una vez importado el catálogo, salvo las imágenes.
- Que la app sea útil sin el CSV, aunque con un catálogo menos completo.

**Non-Goals:**
- Soportar otros Pokémon, otros juegos o varios usuarios.
- Relacionar una carta japonesa o china con su equivalente internacional.
- Descargar datos o imágenes de PokéCottage desde la app.
- Desplegar fuera del equipo local.

## Decisions

### 1. Una sola aplicación Next.js
Las páginas leen Postgres desde el servidor y los cambios se guardan con Server Actions. Una API separada solo agregaría trabajo para un único usuario. SQLite habría bastado, pero se prefiere Postgres y facilita publicar la app más adelante.

### 2. Modelo de datos

| Tabla | Contenido | Clave única |
|---|---|---|
| `series` | Serie y región (`international` / `japan` / `china`) | región + código |
| `sets` | Expansión, serie y fecha de lanzamiento | región + código |
| `cards` | Expansión, número y `excluded` | expansión + número normalizado |
| `card_editions` | Nombre e imagen por idioma | carta + idioma |
| `variants` | Tipo, tamaño, subtipo, marcas (sellos y stickers), patrón, código e-Reader, detalle, `misprint` y `excluded` | carta + clave de variante |
| `printings` | Edición + variante y `excluded` (idioma quitado a mano) | edición + variante |
| `collection_entries` | Impresión y cantidad (`CHECK quantity > 0`) | impresión |

Los nombres de series y expansiones se guardan por idioma en una columna `jsonb`. La cantidad 0 se representa borrando la fila.

El código es el ID de TCGdex cuando existe; si no, el que defina el CSV o la edición manual. El número se normaliza sin ceros a la izquierda ni total (`037/048` → `37`). Todas las tablas del catálogo, salvo `collection_entries`, guardan su origen: `tcgdex`, `csv` o `manual`.

TCGdex mezcla todos los idiomas asiáticos bajo los mismos IDs. El chino simplificado se asigna a la región `china`, y el resto (japonés, chino tradicional, tailandés, indonesio, coreano) a `japan`.

La región forma parte de la clave porque TCGdex usa IDs de serie que solo difieren en mayúsculas (`sm` y `SM`) y nada garantiza que no coincidan en el futuro.

### 3. La clave de variante se deriva de sus atributos
Se forma con tipo, tamaño, subtipo, marcas ordenadas, patrón, código e-Reader y detalle. El patrón corresponde a `foil` en TCGdex. Cada marca guarda si es sello o sticker; TCGdex solo informa sellos (`stamp`), así que los stickers llegan por CSV o edición manual. El detalle distingue casos que ningún otro atributo cubre, como la posición de una carta repetida en un mazo (Battle Academy 2020, 26 y 36). No se usa `variantId` porque no está confirmado que sea estable; solo sirve durante la importación para unir los atributos traducidos, que se leen en inglés o japonés. Si dos variantes de una carta producen la misma clave, la importación falla con un error explícito en vez de fusionarlas.

### 4. Los master sets son consultas, no tablas
- **Todos los idiomas:** una fila por `printing` no excluida, cuya carta y variante tampoco lo estén.
- **Cartas distintas:** una fila por `variant` no excluida, de una carta no excluida; está completa si alguna de sus impresiones tiene copias.

Así no hay datos que sincronizar al cambiar de master set. El volumen, de cientos de filas, no justifica precalcular.

Orden de idioma mostrado en "Cartas distintas": el del filtro, si hay uno; luego inglés, japonés y el resto en orden fijo.

### 5. Importación de TCGdex en dos fases
Es un comando: `pnpm catalog:import`.

1. **Descarga:** en cada idioma busca por Pokédex 133 y por el nombre local de Eevee. Une los IDs por grupo (occidental o asiático) y pide cada uno en todos los idiomas de su grupo. Un 404 significa que no hay edición en ese idioma; cualquier otro fallo se reintenta y luego aborta.
2. **Escritura:** valida las respuestas, descarta la serie `tcgp` y las ediciones que no sean de tipo Pokémon o cuyo nombre no sea Eevee (en chino, las evoluciones contienen ese nombre y se excluyen aparte), y hace *upsert* en una sola transacción.

Nada se escribe hasta terminar la descarga, por lo que un fallo deja el catálogo intacto. Nunca se borran filas ni se tocan `excluded` o `collection_entries`; lo que ya no está en la fuente solo se informa.

### 6. CSV propio y privado
`pnpm catalog:import-csv <archivo>` lee un formato definido por este proyecto, una fila por variante: región, serie, expansión, fecha, número, nombre, idiomas, atributos de la variante, `misprint` y `counts`. Valida todo antes de escribir en una transacción.

- `counts=no` crea o marca la variante como excluida. Así se retira la "normal" genérica cuando existen los códigos e-Reader, y se corrigen los acabados contradictorios.
- `excluded` distingue quién lo decidió: una decisión tomada en la app nunca la cambia una importación.
- Los idiomas son explícitos. Una variante internacional tomada de PokéCottage se registra solo en inglés, porque esa lista no confirma otros idiomas. La excepción son las que reemplazan a una variante de TCGdex, que heredan sus idiomas; si no, la carta desaparecería de "Todos los idiomas" en español, francés, etc.
- El archivo vive en `data/private/`, ignorado por git. El repositorio solo incluye una plantilla con filas inventadas.

Se descartó leer el formato de PokéCottage directamente: ataría la app a una estructura ajena que puede cambiar, y sus términos no permiten redistribuir el contenido. La conversión a nuestro formato se hace una vez, con un script que también queda en `data/private/`.

### 7. Prioridad por origen
El orden es `manual` > `csv` > `tcgdex`. Una importación solo modifica filas de origen igual o inferior al suyo; corregir una fila en la app cambia su origen a `manual`. Registrar cambios campo por campo sería más fino, pero no se justifica para un solo usuario.

Corregir en la app algo importado no puede borrar el original, porque la siguiente importación lo volvería a crear y contaría dos veces:

- **Variante:** la corregida se crea como manual y recibe las impresiones con sus copias; la original queda excluida.
- **Idioma quitado:** la impresión se conserva con `excluded`.
- **Número de carta:** el número original queda reservado por una carta excluida.

Solo se eliminan de verdad los elementos agregados a mano y sin copias. Al eliminar la última variante de una carta manual se elimina la carta.

### 8. Informe de conciliación
Cada variante guarda todas las fuentes que la listaron. Con eso, `pnpm catalog:diff` lista las cartas presentes en ambas cuyas variantes difieren, y separa las que requieren una decisión de las que el CSV solo amplía. No decide nada: cada diferencia se resuelve en el CSV o en la app.

### 9. Filtros en la URL
`?ms=distinct&region=…&serie=…&set=…&lang=…&estado=…`. La página se calcula en el servidor a partir de esos parámetros, y los valores desconocidos se ignoran. Las series se agrupan por región en el selector. La grilla agrupa por serie y no por expansión, porque casi todas las expansiones tienen un solo Eevee; cada carta indica la suya.

### 10. Solo acceso local
La app y Postgres escuchan en `127.0.0.1`, ya que no hay inicio de sesión. Publicarla o abrirla a la red local requiere antes un cambio que agregue autenticación.

### 11. Pruebas
Vitest con respuestas de TCGdex guardadas como fixtures para la importación, y una base Postgres de pruebas para las consultas y restricciones. No se simula la base, porque las restricciones y las correcciones manuales dependen de ella.

## Risks / Trade-offs

- [Ninguna fuente está completa: por ejemplo, TCGdex no devolvió Eevee en coreano] → "Todos los idiomas" será parcial. El progreso aclara que el total corresponde al catálogo disponible, y lo que falte se agrega a mano.
- [Conciliar mal duplica elementos, por ejemplo "normal" y "holo" de la misma carta] → El informe de diferencias debe quedar revisado antes de dar por bueno el catálogo.
- [El CSV privado se sube por error] → `data/private/` se ignora desde la primera tarea y se verifica con `git check-ignore`.
- [Las variantes por idioma pueden no existir en la realidad, por ejemplo una 1.ª edición en cierto idioma] → Se aceptan como vienen y se corrigen a mano, quitando el idioma que no corresponda.
- [Faltan imágenes, sobre todo japonesas, chinas y de lo agregado por CSV] → Marcador con los datos de la carta.
- [La fuente cambia los atributos de una variante y genera una clave nueva] → La variante anterior y sus copias se conservan, y la importación informa la diferencia.
- [La base local se pierde] → Documentar el respaldo con `pg_dump` en el README.
