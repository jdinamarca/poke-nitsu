# Spec Delta

## ADDED Requirements

### Requirement: Cameos de Eevee
El sistema SHALL admitir en el catálogo cartas físicas marcadas como cameo, de cualquier categoría, en cuya ilustración aparece Eevee sin ser el Pokémon de la carta, e identificarlas como cameo en el recuadro y en la ficha.

#### Scenario: Importar un cameo curado
- **WHEN** se ejecuta la importación de TCGdex
- **THEN** cada carta de la lista curada de cameos se agrega con sus idiomas y variantes, marcada como cameo
- **AND** las cartas que no se llaman Eevee y no están en la lista siguen fuera del catálogo

#### Scenario: Ver un cameo
- **WHEN** abro la ficha de Sylveon VMAX de Evolving Skies 212
- **THEN** se indica que es un cameo de Eevee

#### Scenario: Buscar cameos
- **WHEN** escribo "cameo" en el buscador
- **THEN** veo solo cameos

#### Scenario: Cameo en el CSV
- **WHEN** una fila del CSV indica `cameo` = `yes`
- **THEN** la carta queda marcada como cameo
- **AND** un CSV sin la columna `cameo` se importa sin cambiar ninguna marca

#### Scenario: Agregar un cameo a mano
- **WHEN** agrego una carta y marco la casilla "Cameo"
- **THEN** la carta queda marcada como cameo

#### Scenario: La marca no se pierde
- **WHEN** una carta está marcada como cameo y una importación posterior no la marca
- **THEN** sigue marcada como cameo

## MODIFIED Requirements

### Requirement: Alcance del catálogo
El sistema MUST incluir solo cartas físicas de tipo Pokémon en las que aparezca Eevee como Pokémon de la carta, salvo las marcadas como cameo.

#### Scenario: Carta digital
- **WHEN** la fuente devuelve una carta de Pokémon TCG Pocket
- **THEN** la carta no se agrega al catálogo

#### Scenario: Carta de Entrenador
- **WHEN** la fuente devuelve "Eevee Bag"
- **THEN** la carta no se agrega al catálogo

#### Scenario: Carta compartida con otro Pokémon
- **WHEN** la fuente devuelve "Eevee & Snorlax GX"
- **THEN** la carta se agrega al catálogo

#### Scenario: Cameo
- **WHEN** la fuente devuelve Munna de Unified Minds 88, que está en la lista curada de cameos
- **THEN** la carta se agrega al catálogo como cameo
