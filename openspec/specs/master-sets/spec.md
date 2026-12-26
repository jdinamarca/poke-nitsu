# master-sets Specification

## Purpose

Define qué elementos forman cada tipo de master set de Eevee, cuándo se consideran completos y cómo se calcula el progreso.

## Requirements

### Requirement: Elección del master set
El sistema SHALL permitir alternar entre los master sets "Todos los idiomas" y "Cartas distintas", con "Cartas distintas" como opción inicial.

#### Scenario: Cambiar de master set
- **WHEN** cambio de "Cartas distintas" a "Todos los idiomas"
- **THEN** la lista y el progreso se recalculan con las reglas del nuevo master set
- **AND** las copias registradas no cambian

### Requirement: Master set de todos los idiomas
El sistema SHALL contar como un elemento cada combinación de carta, variante e idioma en "Todos los idiomas".

#### Scenario: Misma carta en dos idiomas
- **WHEN** una carta con una sola variante existe en inglés y en español
- **THEN** aporta dos elementos

#### Scenario: Copia en un solo idioma
- **WHEN** tengo esa carta solo en inglés
- **THEN** el elemento en inglés está completo y el elemento en español falta

### Requirement: Master set de cartas distintas
El sistema SHALL contar como un elemento cada combinación de carta y variante en "Cartas distintas", sin importar en cuántos idiomas exista.

#### Scenario: Misma expansión y número en varios idiomas
- **WHEN** una carta con una sola variante existe en inglés, español y francés con la misma expansión y número
- **THEN** aporta un solo elemento

#### Scenario: Carta japonesa con otra numeración
- **WHEN** una carta japonesa tiene una expansión y un número distintos de los internacionales
- **THEN** aporta su propio elemento

#### Scenario: Carta china
- **WHEN** una ilustración existe en una expansión japonesa y en otra de chino simplificado
- **THEN** aporta un elemento por cada región

#### Scenario: Carta con dos variantes
- **WHEN** una carta existe en versión normal y reverse
- **THEN** aporta dos elementos

### Requirement: Cualquier idioma completa una carta distinta
El sistema SHALL considerar completo un elemento de "Cartas distintas" cuando tengo al menos una copia de esa carta y variante en cualquier idioma.

#### Scenario: Copia en español
- **WHEN** tengo la variante normal de una carta solo en español
- **THEN** el elemento de esa variante está completo
- **AND** se indica que la copia es en español

### Requirement: Idioma mostrado por defecto
El sistema SHALL mostrar los elementos de "Cartas distintas" en inglés y, si no existe esa edición, en otro idioma disponible.

#### Scenario: Carta con edición en inglés
- **WHEN** una carta existe en inglés y en francés
- **THEN** se muestra la edición en inglés

#### Scenario: Carta japonesa con varios idiomas
- **WHEN** una carta existe en japonés y chino tradicional, pero no en inglés
- **THEN** se muestra la edición en japonés

### Requirement: Filtro de idioma en cartas distintas
El sistema SHALL mostrar, al filtrar "Cartas distintas" por idioma, los elementos que existen en ese idioma, presentados en él.

#### Scenario: Filtrar por español
- **WHEN** filtro "Cartas distintas" por español
- **THEN** solo veo cartas con edición en español, mostradas en español
- **AND** cada elemento sigue completo si tengo una copia en otro idioma

### Requirement: Progreso
El sistema SHALL mostrar los elementos completos, el total y el porcentaje, tanto del master set completo como de la selección filtrada.

#### Scenario: Progreso de una expansión
- **WHEN** filtro por una expansión con 4 elementos y tengo 1
- **THEN** la selección muestra 1 de 4 y 25 %
- **AND** el progreso general sigue visible

#### Scenario: Copias repetidas
- **WHEN** tengo 3 copias de la misma impresión
- **THEN** cuentan como un solo elemento completo

#### Scenario: Filtro por estado
- **WHEN** aplico el filtro "Me faltan"
- **THEN** el progreso de la selección se calcula sin considerar ese filtro

### Requirement: Exclusión de elementos
El sistema SHALL permitir excluir de ambos master sets una carta completa o una variante, y volver a incluirlas.

#### Scenario: Excluir una carta
- **WHEN** excluyo una carta
- **THEN** desaparece de la lista y del total de ambos master sets
- **AND** se conservan sus copias registradas

#### Scenario: Excluir una variante
- **WHEN** excluyo la variante reverse de una carta
- **THEN** solo deja de contar esa variante, en todos sus idiomas

#### Scenario: Volver a incluir
- **WHEN** consulto los elementos excluidos e incluyo uno
- **THEN** vuelve a la lista y al total con sus copias

### Requirement: Errores de impresión
El sistema SHALL agregar como excluidas las variantes marcadas como error de impresión.

#### Scenario: Error de impresión nuevo
- **WHEN** se importa la variante "1st Edition d Misprint" de Jungle
- **THEN** aparece entre los elementos excluidos y no suma al total

#### Scenario: Error de impresión incluido
- **WHEN** incluyo esa variante y repito la importación
- **THEN** sigue contando en el total

### Requirement: Cameos en el master set
El sistema SHALL dejar fuera de los master sets, del progreso y de la lista los cameos, salvo que elija "Con cameos" o "Solo cameos" en el control "Cameos", y SHALL conservar esa elección en la dirección de la página.

#### Scenario: Por defecto
- **WHEN** abro la colección sin elegir nada en "Cameos"
- **THEN** no veo cameos y el progreso no los cuenta

#### Scenario: Con cameos
- **WHEN** elijo "Con cameos"
- **THEN** veo las cartas de Eevee y los cameos, y el progreso cuenta ambos

#### Scenario: Solo cameos
- **WHEN** elijo "Solo cameos"
- **THEN** veo solo cameos, y el progreso general y el de la selección cuentan solo cameos

#### Scenario: Recargar
- **WHEN** recargo la página con "Solo cameos" elegido
- **THEN** sigue elegido "Solo cameos"
