# Design

## Context

Las funciones ya están construidas y fusionadas en `main` (pull request #1). Este documento registra las decisiones técnicas que se tomaron al implementarlas, para que los cambios futuros las conozcan. Motivación: ver proposal.md. Requisitos: ver specs/.

## Goals / Non-Goals

**Goals:**
- Dejar constancia de las decisiones de datos y de interfaz que no se deducen de los requisitos.

**Non-Goals:**
- Cambiar comportamiento o código.
- Precios en línea, historial de precios o importación de enlaces de tiendas por carta.

## Decisions

1. **Imágenes propias por nombre de archivo.** La carpeta `data/private/images/` (ignorada por git) usa nombres `region.expansion_numero.idioma.ext`. La ruta `/imagenes/[file]` sirve solo los archivos listados en esa carpeta, lo que evita recorrer rutas fuera de ella. Alternativa descartada: guardar las imágenes en la base, que la haría pesada y difícil de respaldar.
2. **Respaldo de imagen en el navegador.** Cada recuadro recibe como máximo dos candidatas: primero la del idioma mostrado y luego otra, según el orden de idiomas. Si la primera falla al cargar (`onError`), se pasa a la siguiente. Así se cubren tanto la imagen que falta como el enlace roto, sin consultar la fuente desde el servidor.
3. **Ilustrador con origen propio.** `cards.illustrator` lleva al lado `illustrator_by` (tcgdex, csv o manual) para aplicar la prioridad entre fuentes sin tocar `cards.origin`, que se usa al renumerar. Una corrección manual vacía quita el ilustrador.
4. **Búsqueda en el navegador.** El servidor arma, para cada elemento, un texto normalizado (sin tildes ni signos y sin palabras repetidas). El cliente filtra al escribir, con `useDeferredValue`, y actualiza `?q=` con `history.replaceState`. Los filtros leen `q` de la dirección al cambiar, para no perderla. Alternativa descartada: filtrar en el servidor, que exigiría consultar la base en cada tecla.
5. **La cantidad sigue en `collection_entries`.** Los detalles van en una tabla `copies` aparte, con a lo sumo tantas filas como copias. Las copias sin detalles siguen siendo solo un número. Se descartó convertir cada copia en una fila, porque obligaba a reescribir el cálculo de progreso y todas las consultas de cantidad.
6. **Deseos por impresión.** La tabla `wishes` usa como clave la impresión, porque precio y disponibilidad cambian con el idioma. En "Cartas distintas" se muestra primero la impresión deseada, para que la estrella del recuadro refleje el deseo.
7. **Dinero como `numeric(12,2)` con moneda.** Se suma por moneda, sin convertir entre ellas, y se muestra con formato chileno.

## Risks / Trade-offs

- [Los enlaces de búsqueda de precio dependen de las URL de las tiendas] → Si cambian, basta con actualizar dos plantillas; no hay datos guardados que migrar.
- [Las imágenes propias no están en git] → Se respaldan aparte (iCloud Drive, 2026-12-26). El README indica cómo nombrarlas.
- [Lo invertido no convierte monedas] → Es intencional: un tipo de cambio desactualizado daría una cifra engañosa.
