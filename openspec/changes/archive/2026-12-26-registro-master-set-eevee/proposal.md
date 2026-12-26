# Proposal

## Why

Quiero completar el master set de Eevee y necesito saber qué cartas existen, cuáles tengo y cuáles me faltan. Según si cuento cada idioma por separado o no, el objetivo cambia, así que la app debe permitir elegir entre ambos criterios sin registrar la colección dos veces.

## What Changes

- Crear la base de la aplicación web, de uso personal y local.
- Importar desde TCGdex las cartas físicas de Eevee, con sus series, expansiones, idiomas y variantes.
- Completar el catálogo con un archivo CSV local y privado, porque TCGdex omite más de la mitad de los elementos conocidos.
- Agregar y corregir a mano cartas y variantes.
- Permitir elegir entre dos master sets: **Todos los idiomas** y **Cartas distintas**.
- Registrar cuántas copias tengo de cada impresión.
- Mostrar el progreso del master set elegido.
- Filtrar por región, serie, expansión, idioma y estado (la tengo / me falta).
- Excluir del master set cartas completas o variantes sueltas.

Supuestos:

- Las variantes (normal, reverse, holo, patrones como Poké Ball o Master Ball, 1.ª edición, sellos, stickers, jumbo, códigos e-Reader) cuentan por separado en ambos master sets.
- Las cartas japonesas y las chinas simplificadas tienen expansiones propias, por lo que cuentan como distintas de las internacionales y entre sí.
- Los errores de impresión se registran, pero no cuentan hasta que los incluya.
- Las cartas de Eevee con otro Pokémon (Eevee & Snorlax GX) o con dueño (Lt. Surge's Eevee) cuentan. Las de Entrenador (Eevee Bag) no.

Fuera de alcance: evoluciones de Eevee, cartas digitales de Pokémon TCG Pocket, vista de carpeta, estado de conservación, gradeo, precios, fotos propias, importación de una colección existente, publicación en internet e inicio de sesión.

## Capabilities

### New Capabilities

- `card-catalog`: catálogo de cartas físicas de Eevee, formado por fuentes importadas y edición manual, y su exploración con filtros.
- `master-sets`: tipos de master set, reglas de conteo, exclusiones y progreso.
- `collection-tracking`: registro de las copias que poseo.

### Modified Capabilities

Ninguna.

## Impact

- Proyecto nuevo: se agregan la aplicación, la base de datos y sus migraciones.
- Dependencia externa: API pública de TCGdex, solo durante la importación, y sus imágenes al navegar.
- Datos privados: el CSV se prepara a partir de la lista de PokéCottage, cuyos términos permiten el uso personal pero no la redistribución. Queda fuera de git y la app no consulta esa web.
- Requisitos locales: Node.js, pnpm y Docker.
