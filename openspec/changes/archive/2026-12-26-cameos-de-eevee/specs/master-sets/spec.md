# Spec Delta

## ADDED Requirements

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
