# poke-nitsu

App web personal para registrar el master set de Eevee (Pokémon TCG). Funciona solo en
este equipo: no tiene inicio de sesión y no debe exponerse a la red.

La planificación está en `openspec/`.

## Instalación

Requiere Node.js 22.20 o superior, pnpm y Docker.

```bash
pnpm install
docker compose up -d --wait   # Postgres en 127.0.0.1:5433
pnpm db:migrate
pnpm catalog:import           # cerca de un minuto
pnpm dev                      # http://127.0.0.1:3000
```

No hace falta configurar nada. Para usar otra base, define las variables de `.env.example`
en tu terminal.

## Uso

- **Colección:** elige el master set y los filtros; quedan en la dirección de la página.
- **Buscar:** escribe expansión, código, número, año, región, idioma o variante (`neo 49`, `mcdonalds 2024 es`).
  No importan tildes, mayúsculas ni orden; se combina con los filtros. Con teclado, `/` abre el buscador,
  `Esc` lo borra y basta con escribir tras marcar una carta para buscar la siguiente.
- **Copias:** en la ficha de una carta, cada copia puede llevar dónde está (carpeta, página y bolsillo),
  cómo la conseguiste (compra con lo pagado, intercambio con lo que diste, regalo o sobre), fecha,
  condición, gradeo y notas. El recuadro de la colección muestra dónde está, y el buscador encuentra
  por carpeta. La colección suma lo invertido en compras. Una copia con detalles no se borra con «−»:
  se quita con «Eliminar copia».
- **Cameos:** cartas donde Eevee aparece en la ilustración sin ser el Pokémon de la carta. Por defecto no
  cuentan; el filtro «Cameos» permite verlas junto a las demás o solas. Las de TCGdex están en
  `src/catalog/tcgdex/cameos.ts`, cada una revisada mirando su ilustración. Las demás se agregan a mano
  con la casilla «Cameo» o por CSV.
- **Lista de deseos:** la estrella de cada carta la agrega; en la ficha se fija la prioridad y el precio
  máximo. El filtro «En deseos» las reúne, y la ficha enlaza búsquedas de precio en TCGplayer y Cardmarket.
  "La tengo" registra una copia en el idioma que se muestra.
- **Detalle:** abre una carta para registrar copias en otro idioma, o para corregir,
  excluir o agregar variantes.
- **Agregar carta:** para una carta que falta en el catálogo.
- **Excluidas:** lo que no cuenta, con la opción de volver a incluirlo.

## Catálogo

Hay tres orígenes. Cuando se contradicen manda el de mayor prioridad, sin importar el orden
en que se importen:

1. **Manual:** lo que corrijas tú.
2. **CSV:** un archivo tuyo que completa lo que falta.
3. **TCGdex:** la base, desde su API pública.

Repetir una importación no duplica cartas, no borra nada y no cambia tus copias ni tus
exclusiones. Si algo falla, el catálogo queda como estaba.

| Comando | Qué hace |
|---|---|
| `pnpm catalog:import` | Importa desde TCGdex |
| `pnpm catalog:import-csv <archivo>` | Importa un CSV |
| `pnpm catalog:diff` | Muestra en qué cartas difieren TCGdex y el CSV |

### Formato del CSV

Una fila por variante. `data/catalog-template.csv` es un ejemplo con datos inventados.

| Columna | Valor |
|---|---|
| `region` | `international`, `japan` o `china` (chino simplificado) |
| `series_code`, `series_name`, `set_code`, `set_name` | Usa el código de TCGdex si la expansión existe allí |
| `release_date` | `AAAA-MM-DD` o vacío |
| `number` | `037/048` y `37` son equivalentes |
| `card_name` | Se aplica a todos los idiomas de la fila; vacío conserva el de TCGdex |
| `languages` | Separados por `\|`: `en\|es` |
| `type` | `normal`, `reverse` o `holo` |
| `size` | `standard` (o vacío) o `jumbo` |
| `subtype`, `foil`, `detail` | Opcionales. `foil` es el patrón: `pokeball`, `masterball`, `cosmos`… |
| `stamps`, `stickers` | Opcionales, separados por `\|` |
| `ereader_code` | Opcional |
| `misprint` | `yes` si es un error de impresión; no cuenta salvo que `counts` sea `yes` |
| `counts` | `no` para que la variante no cuente en los master sets |
| `illustrator` | Opcional; la columna puede faltar. Debe coincidir en todas las filas de la carta |
| `cameo` | Opcional: `yes` si Eevee aparece en la ilustración sin ser el Pokémon de la carta |

Para resolver una diferencia de `catalog:diff`, agrega al CSV la variante de TCGdex: con
`counts` en `no` si sobra, o vacío si es correcta.

**Privacidad:** guarda tu CSV en `data/private/`, que git ignora. Si lo armaste a partir de
la lista de otra web, no lo publiques.

## Imágenes propias

La app muestra las imágenes de TCGdex. Para completar o reemplazar una, guarda el archivo en
`data/private/images/` (git lo ignora) y recarga la página. El nombre indica a qué carta
corresponde: `region.expansión_número.idioma`, por ejemplo `japan.SM12_74.ja.png`. Usa los
mismos códigos que el CSV, con el número sin ceros a la izquierda. Sirve PNG, JPG, WebP o AVIF.
Si falta la imagen de un idioma o no carga, se muestra la de otro con un aviso.

## Respaldo

```bash
mkdir -p backups
docker compose exec -T db pg_dump -U poke -Fc poke_nitsu > backups/poke_nitsu.dump
```

Para restaurarlo, reemplazando la base actual:

```bash
docker compose exec -T db pg_restore -U poke -d poke_nitsu --clean --if-exists < backups/poke_nitsu.dump
```

`docker compose down -v` borra la base. Sin `-v`, los datos se conservan.

## Desarrollo

```bash
pnpm test        # usa poke_nitsu_test y la vacía
pnpm typecheck
pnpm lint
pnpm build
```
