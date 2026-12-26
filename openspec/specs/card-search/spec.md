# card-search Specification

## Purpose
Permite encontrar rápidamente cartas de la colección escribiendo texto libre, para marcarlas sin recorrer los filtros.

## Requirements

### Requirement: Búsqueda por texto
El sistema SHALL filtrar los elementos de la colección por un texto libre que se compara con la expansión (en todos sus nombres), los códigos de expansión y serie, el número, el año de lanzamiento, la región, el idioma, la variante, el ilustrador y la ubicación de sus copias.

#### Scenario: Buscar por expansión y número
- **WHEN** escribo "neo 49"
- **THEN** veo Crossing the Ruins 49 y ninguna carta sin ese número

#### Scenario: Buscar por ilustrador
- **WHEN** escribo "kusube"
- **THEN** veo solo cartas ilustradas por Aya Kusube

#### Scenario: Buscar por idioma
- **WHEN** escribo "mcdonalds 2024 es" en "Todos los idiomas"
- **THEN** veo la impresión en español de McDonald's Collection 2024

#### Scenario: Buscar por carpeta
- **WHEN** escribo "binder eevee"
- **THEN** veo las cartas que tienen copias en la carpeta "Binder Eevee"

### Requirement: Comparación tolerante
El sistema MUST ignorar tildes, mayúsculas, apóstrofos y el orden de las palabras, y exigir que cada palabra escrita coincida: las palabras con letras como comienzo de una palabra y los números completos.

#### Scenario: Sin tildes ni apóstrofo
- **WHEN** escribo "japon mcdonalds"
- **THEN** coincide con "Japón" y "McDonald's"

#### Scenario: Comienzo de palabra
- **WHEN** escribo "cro"
- **THEN** coincide con "Crossing the Ruins..."

#### Scenario: Número completo
- **WHEN** escribo "49"
- **THEN** no coincide con la carta número 149

#### Scenario: Todas las palabras
- **WHEN** escribo "mcdonalds japon" y ninguna carta cumple ambas
- **THEN** veo un mensaje de que nada coincide, con opciones para borrar la búsqueda o ver todas las cartas

### Requirement: Búsqueda combinada con los filtros
El sistema SHALL aplicar la búsqueda junto con el master set y los filtros, y calcular el progreso de la selección sobre lo que coincide.

#### Scenario: Buscar con un filtro
- **WHEN** elijo la región Japón y escribo "promo"
- **THEN** veo solo promos japonesas
- **AND** "De esta selección tienes" cuenta solo esas cartas

#### Scenario: Cambiar un filtro conserva la búsqueda
- **WHEN** tengo escrita una búsqueda y cambio un filtro
- **THEN** la búsqueda sigue aplicada

### Requirement: Búsqueda compartible
El sistema SHALL conservar la búsqueda en la dirección de la página.

#### Scenario: Recargar o volver
- **WHEN** recargo la página, o abro una carta y vuelvo a la colección
- **THEN** veo la misma búsqueda aplicada

#### Scenario: Abrir una dirección con búsqueda
- **WHEN** abro la colección con `?q=kusube`
- **THEN** el buscador muestra "kusube" y la lista coincide con esa búsqueda

### Requirement: Marcado continuo con teclado
El sistema SHALL permitir buscar y marcar varias cartas seguidas sin usar el ratón para volver al buscador.

#### Scenario: Atajo para buscar
- **WHEN** presiono "/" fuera de un campo de texto
- **THEN** el foco pasa al buscador con su texto seleccionado

#### Scenario: Escribir después de marcar
- **WHEN** marco una carta y escribo otra búsqueda
- **THEN** el texto nuevo reemplaza al anterior en el buscador

#### Scenario: Borrar con Esc
- **WHEN** presiono Esc en el buscador con texto escrito
- **THEN** la búsqueda se borra y vuelvo a ver todos los elementos de los filtros
