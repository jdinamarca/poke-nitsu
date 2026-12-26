# Proposal

## Why

Muchos coleccionistas de Eevee también buscan los cameos: cartas donde Eevee aparece en la ilustración sin ser el Pokémon de la carta. Hoy el catálogo los excluye por definición. Los jumbos de Eevee ya se importan desde TCGdex como variantes; los que faltan son cameos o no están en ninguna fuente verificable.

## What Changes

- El catálogo admite **cameos**: cartas marcadas como tales, de cualquier categoría, en las que Eevee aparece en la ilustración.
- Los cameos se importan desde TCGdex con una lista curada de cartas, cada una confirmada mirando su ilustración. También se pueden marcar en el CSV (columna opcional `cameo`) y al agregar una carta a mano.
- Por defecto los cameos **no cuentan** en el master set ni en el progreso. Un control "Cameos" permite elegir entre sin cameos, con cameos o solo cameos. La elección queda en la dirección.
- Cada cameo se identifica como tal en su recuadro y en su ficha, y se puede encontrar buscando "cameo".
- **Jumbos:** sin cambios de comportamiento. Siguen siendo variantes de tamaño jumbo de la carta. Un jumbo con Eevee de fondo es un cameo con variante jumbo.

## Capabilities

### New Capabilities
<!-- Ninguna -->

### Modified Capabilities
- `card-catalog`: el alcance incluye los cameos, y se agregan su importación curada y su marca en el CSV y al agregar a mano.
- `master-sets`: los cameos quedan fuera del master set y del progreso, salvo que se incluyan con el control "Cameos".

## Impact

- Base de datos: columna `cards.cameo` (migración nueva).
- Importación de TCGdex: lista curada de cameos que no exige que la carta se llame Eevee.
- CSV: columna opcional `cameo`.
- Interfaz: control "Cameos" en los filtros, marca en el recuadro y en la ficha, y casilla al agregar una carta.
