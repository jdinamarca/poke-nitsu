# Proposal

## Why

En un master set todas las cartas terminan en carpetas (binders), y para encontrar una hay que saber en qué carpeta, página y bolsillo está. Hoy la ubicación es un texto libre que no se puede ordenar ni buscar bien. Además, no todas las cartas se compran: muchas llegan por intercambio, regalo o sobre, y eso no se puede registrar.

## What Changes

- La ubicación de cada copia pasa a ser **carpeta, página y bolsillo**, con sugerencia de las carpetas ya usadas. El texto libre anterior se migra a la carpeta.
- Cada copia indica **cómo se consiguió**: compra (con lo pagado), intercambio (con lo entregado a cambio), regalo o sacada de un sobre. Las copias que tenían precio quedan como compra.
- El recuadro de la colección muestra dónde está la carta, y el buscador encuentra por carpeta, página o bolsillo.
- La condición y el gradeo se mantienen igual, agrupados como "Estado" en el formulario.

## Capabilities

### New Capabilities
<!-- Ninguna -->

### Modified Capabilities
- `collection-tracking`: el detalle de cada copia reemplaza el texto libre de ubicación por carpeta, página y bolsillo, y agrega la forma de adquisición.
- `card-search`: la búsqueda también compara la ubicación de las copias.

## Impact

- Base de datos: columnas nuevas en `copies` (`binder`, `page`, `pocket`, `acquisition`, `traded_for`) y se elimina `location`, después de copiar su contenido a `binder` (migraciones `0005` y `0006`).
- Interfaz: formulario de copia en tres grupos (dónde está, cómo la conseguiste y estado), ubicación en el recuadro y búsqueda.
