# Tasks

Todo lo especificado aquí ya estaba implementado y fusionado en `main` (pull request #1) cuando se escribió este cambio. Las tareas registran cómo se verificó cada parte.

## 1. Imágenes

- [x] 1.1 Servir las imágenes propias con prioridad sobre TCGdex y responder 404 a lo que no está en la carpeta; verificado con `tests/local-images.test.ts` y en el navegador (0 imágenes rotas)
- [x] 1.2 Mostrar la imagen de otro idioma con aviso cuando falta o no carga; verificado en el navegador con `tk-xy-su` 4 en italiano, cuyo enlace de TCGdex da 404

## 2. Ilustrador

- [x] 2.1 Guardar el ilustrador desde TCGdex y desde la columna opcional del CSV, con prioridad por origen y corrección manual; verificado con las pruebas "ilustrador" de `tests/collection.test.ts` y `tests/csv.test.ts`
- [x] 2.2 Cargar los ilustradores en la base real; verificado: 315 de 322 cartas con ilustrador

## 3. Buscador y filtros

- [x] 3.1 Búsqueda por texto con comparación tolerante; verificado con `tests/search.test.ts` y "texto de búsqueda" en `tests/master-set.test.ts`
- [x] 3.2 Búsqueda combinada con los filtros, conservada en la dirección y con atajos de teclado; verificado con un recorrido en el navegador en escritorio y celular
- [x] 3.3 Estados "Repetidas" y "En deseos"; verificado con "repetidas" en `tests/master-set.test.ts` y "lista de deseos" en `tests/details.test.ts`

## 4. Copias y deseos

- [x] 4.1 Detalle de cada copia, protección al bajar la cantidad y lo invertido por moneda; verificado con `tests/details.test.ts` y un recorrido en el navegador en escritorio y celular
- [x] 4.2 Lista de deseos con prioridad, precio máximo y nota, y enlaces de búsqueda de precio; verificado con `tests/details.test.ts` y el mismo recorrido

## 5. Especificación

- [x] 5.1 Escribir las especificaciones de este cambio; verificado con `openspec validate especificar-funciones-posteriores`

## Workflow follow-up

- Archivar el cambio sincronizando sus especificaciones con `openspec/specs/`.
