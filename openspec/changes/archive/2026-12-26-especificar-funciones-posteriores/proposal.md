# Proposal

## Why

Después del cambio `registro-master-set-eevee` se agregaron funciones que ya están en `main`, pero sin especificación. Las especificaciones describen una app que ya no es la real. Este cambio documenta como requisitos el comportamiento ya construido y probado, para que los próximos cambios partan de un contrato completo.

## What Changes

- **Imágenes propias:** una carpeta local de imágenes con prioridad sobre las de la fuente. Si falta la imagen del idioma o no carga, se muestra la de otro idioma con un aviso.
- **Ilustrador:** cada carta guarda su ilustrador. Se importa de TCGdex y del CSV (columna opcional), se corrige a mano y se muestra en la ficha.
- **Buscador:** búsqueda por texto libre sobre la colección, combinable con los filtros, que se conserva en la dirección y tiene atajos de teclado.
- **Estados nuevos en el filtro:** "Repetidas" y "En deseos", además de "Las tengo" y "Me faltan".
- **Detalle de cada copia:** condición, gradeo, precio, fecha de compra, ubicación y notas. Lo invertido se suma por moneda.
- **Protección de copias con detalles:** bajar la cantidad no borra una copia descrita; se quita con "Eliminar copia".
- **Lista de deseos:** se marca con una estrella, por impresión, con prioridad, precio máximo y nota. La ficha enlaza búsquedas de precio en tiendas.

No hay cambios de comportamiento: todo ya está implementado. Este cambio solo agrega especificación.

## Capabilities

### New Capabilities
- `card-search`: búsqueda por texto libre sobre los elementos de la colección.
- `wishlist`: lista de deseos por impresión y búsqueda de precios en tiendas.

### Modified Capabilities
- `card-catalog`: ilustrador, imágenes propias e imagen de otro idioma, y estados nuevos en el filtro.
- `collection-tracking`: detalle de cada copia, protección al bajar la cantidad y lo invertido.

## Impact

- Solo documentación en `openspec/`. No cambia código, datos ni migraciones.
- Las especificaciones resultantes reflejan las migraciones ya aplicadas: `0002_card_illustrator` y `0003_copies_and_wishes`.
