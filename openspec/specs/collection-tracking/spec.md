# collection-tracking Specification

## Purpose

Registra cuántas copias poseo de cada impresión de una carta, como fuente única para calcular el avance de cualquier master set.

## Requirements

### Requirement: Registro de copias
El sistema SHALL permitir registrar cuántas copias tengo de cada impresión, identificada por carta, variante e idioma.

#### Scenario: Marcar una carta
- **WHEN** marco como obtenida una impresión que no tenía
- **THEN** queda registrada con 1 copia y el progreso se actualiza

#### Scenario: Registrar repetidas
- **WHEN** cambio la cantidad a 3
- **THEN** la impresión muestra 3 copias

#### Scenario: Quitar la última copia
- **WHEN** cambio la cantidad a 0
- **THEN** la impresión vuelve a aparecer como faltante

### Requirement: Idioma de la copia
El sistema SHALL registrar por defecto en "Cartas distintas" el idioma mostrado y permitir elegir otro idioma disponible.

#### Scenario: Marcado rápido
- **WHEN** marco una carta mostrada en inglés
- **THEN** se registra una copia en inglés

#### Scenario: Copia en otro idioma
- **WHEN** abro el detalle de la carta y registro una copia en español
- **THEN** la copia queda registrada en español

### Requirement: Cantidades válidas
El sistema MUST aceptar solo cantidades enteras iguales o mayores que 0.

#### Scenario: Cantidad inválida
- **WHEN** intento guardar -1 o 1,5
- **THEN** el sistema rechaza el cambio y conserva la cantidad anterior

### Requirement: Persistencia de la colección
El sistema SHALL conservar las copias registradas entre sesiones y avisar si un cambio no pudo guardarse.

#### Scenario: Volver a abrir la app
- **WHEN** cierro y vuelvo a abrir la aplicación
- **THEN** veo las mismas copias

#### Scenario: Error al guardar
- **WHEN** la base de datos no está disponible al guardar un cambio
- **THEN** veo un error y la cantidad vuelve a su valor anterior
