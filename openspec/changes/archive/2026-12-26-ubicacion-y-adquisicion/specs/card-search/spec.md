# Spec Delta

## MODIFIED Requirements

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
