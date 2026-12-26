# Tasks

## 1. Base del proyecto

- [x] 1.1 Crear la app Next.js con TypeScript, Tailwind y pnpm en la raíz, sin alterar `openspec/` ni `.claude/`; verificar que `pnpm build` y `pnpm lint` terminan sin errores
- [x] 1.2 Configurar shadcn/ui y Vitest; verificar que `pnpm test` ejecuta una prueba mínima
- [x] 1.3 Agregar Docker Compose con Postgres en `127.0.0.1`, un volumen persistente, una base de pruebas y `.env.example`, e ignorar `.env` y `data/private/` en git; verificar que ambas bases aceptan conexiones y que `git check-ignore` reconoce ambas rutas
- [x] 1.4 Hacer que `pnpm dev` y `pnpm start` escuchen solo en `127.0.0.1`; verificar la dirección con `lsof`
- [x] 1.5 Escribir el README con instalación y arranque; verificar los comandos desde un clon limpio

## 2. Modelo de datos

- [x] 2.1 Definir con Drizzle las tablas de design.md (decisión 2) y generar la migración; verificar que se aplica sobre una base vacía
- [x] 2.2 Probar las restricciones contra la base de pruebas: claves únicas, rechazo de cantidades menores que 1, un mismo código e-Reader en dos tiradas, y patrones, sellos y stickers como variantes separadas; verificar que las pruebas pasan

## 3. Importación desde TCGdex

- [x] 3.1 Crear el cliente de TCGdex con validación de respuestas, límite de concurrencia, reintentos y tratamiento del 404; verificar con pruebas cada caso
- [x] 3.2 Implementar el descubrimiento por Pokédex y por nombre local, uniendo IDs por grupo de idiomas; verificar con fixtures que incluye `me06-078` y `2018sm-fr-37`
- [x] 3.3 Implementar la normalización: descartar Pocket y Entrenador, conservar Eevee & Snorlax GX, asignar la región y derivar la clave de variante; verificar con pruebas, incluidos la colisión de claves y el chino simplificado
- [x] 3.4 Implementar la escritura transaccional y el comando `pnpm catalog:import` con su resumen por idioma; verificar con pruebas que repetirla no duplica, que conserva copias y exclusiones, y que un fallo no modifica nada
- [x] 3.5 Ejecutar la importación real y comparar con las cifras de TCGdex de design.md; verificar que toda diferencia queda explicada
- [x] 3.6 Documentar en el README la importación y el respaldo con `pg_dump`; verificar restaurando un respaldo en una base vacía

## 4. CSV privado y conciliación

- [x] 4.1 Definir el formato del CSV, su validación y una plantilla con filas inventadas; verificar con pruebas que los errores indican la fila y que no se escribe nada
- [x] 4.2 Implementar `pnpm catalog:import-csv` con `counts`, `misprint` y prioridad por origen; verificar con pruebas los escenarios de importación desde CSV, prioridad entre fuentes y errores de impresión, en ambos órdenes de importación
- [x] 4.3 Implementar `pnpm catalog:diff`; verificar con una prueba que informa el caso "normal" frente a "holo"
- [x] 4.4 Preparar en `data/private/` el CSV a partir de la lista de PokéCottage, con expansiones asociadas a las de TCGdex; verificar que las 447 entradas quedan convertidas o con un motivo de descarte, y que git no ve el archivo
- [x] 4.5 Importar el CSV y revisar el informe de diferencias con el usuario; verificar que cada diferencia queda resuelta o aceptada, que las cartas con códigos e-Reader no cuentan además la variante genérica y que el total queda explicado
- [x] 4.6 Documentar en el README el formato, el orden de importación y la privacidad del archivo; verificar el comando con la plantilla

## 5. Master sets y progreso

- [x] 5.1 Implementar la consulta de "Todos los idiomas"; verificar con pruebas los escenarios de su requisito
- [x] 5.2 Implementar la consulta de "Cartas distintas" con el idioma mostrado y el completado por cualquier idioma; verificar con pruebas los escenarios de esos requisitos
- [x] 5.3 Agregar los filtros por región, serie, expansión, idioma y estado a ambas consultas; verificar con pruebas las combinaciones y el filtro de idioma en "Cartas distintas"
- [x] 5.4 Calcular el progreso general y el de la selección; verificar con pruebas las copias repetidas, las exclusiones de cartas y variantes, el filtro de estado y un total de 0

## 6. Exploración

- [x] 6.1 Implementar la lectura y escritura de filtros en la URL; verificar con pruebas que ignora valores inválidos y limpia la serie y la expansión que no correspondan al cambiar de región o de serie
- [x] 6.2 Crear la grilla de cartas con sus datos y el marcador sin imagen; verificar en el navegador con una carta con imagen y otra sin ella
- [x] 6.3 Crear el selector de master set, los filtros y el estado sin resultados; verificar en el navegador que recargar conserva la vista
- [x] 6.4 Mostrar ambos progresos y la aclaración sobre el catálogo disponible; verificar que cambian al filtrar

## 7. Registro y edición

- [x] 7.1 Implementar las acciones para fijar la cantidad y excluir o incluir cartas y variantes; verificar con pruebas que rechazan -1 y 1,5 y que 0 elimina el registro
- [x] 7.2 Agregar el marcado rápido en la grilla, con reversión y aviso si falla; verificar deteniendo Postgres durante un cambio
- [x] 7.3 Crear el detalle de la carta con cantidad por idioma y variante; verificar que una copia en español completa la carta distinta e indica su idioma
- [x] 7.4 Crear la vista de elementos excluidos; verificar que excluir y volver a incluir una carta y una variante conserva las copias
- [x] 7.5 Implementar el alta, la corrección y la eliminación manual de cartas, idiomas y variantes; verificar con pruebas los escenarios de edición manual, incluidos duplicados y elementos con copias
- [x] 7.6 Crear los formularios de edición manual; verificar en el navegador que una variante agregada aparece como faltante

## 8. Verificación integral

- [x] 8.1 Recorrer en el navegador, en tamaño de escritorio y de celular: filtrar, marcar, cambiar de master set, agregar una variante a mano y recargar; verificar que los datos y el progreso coinciden con la base
- [x] 8.2 Ejecutar `pnpm lint`, `pnpm test` y `pnpm build`; verificar que terminan sin errores
