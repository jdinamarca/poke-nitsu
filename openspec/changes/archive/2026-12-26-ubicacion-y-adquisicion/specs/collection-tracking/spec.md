# Spec Delta

## ADDED Requirements

### Requirement: Ubicación en carpetas
El sistema SHALL permitir indicar para cada copia la carpeta, la página y el bolsillo donde está, sugerir las carpetas ya usadas y mostrar la ubicación en el recuadro de la colección.

#### Scenario: Ubicar una copia
- **WHEN** describo una copia en la carpeta "Binder Eevee", página 3, bolsillo 5
- **THEN** la ficha indica "Está en Binder Eevee, página 3, bolsillo 5"
- **AND** el recuadro de la carta en la colección indica "En Binder Eevee, página 3, bolsillo 5"

#### Scenario: Varias copias ubicadas
- **WHEN** una carta tiene 2 copias ubicadas en lugares distintos
- **THEN** el recuadro muestra la primera ubicación e indica que hay 1 más

#### Scenario: Carpetas sugeridas
- **WHEN** describo otra copia
- **THEN** el campo de carpeta sugiere las carpetas que ya usé

#### Scenario: Posición inválida
- **WHEN** intento guardar la página 0 o el bolsillo 2,5
- **THEN** el sistema rechaza el cambio y conserva la copia anterior

### Requirement: Forma de adquisición
El sistema SHALL permitir indicar si cada copia se compró, se obtuvo por intercambio, fue un regalo o salió de un sobre, guardar lo pagado solo en una compra y lo entregado a cambio solo en un intercambio.

#### Scenario: Compra
- **WHEN** indico que compré una copia en 25.000 CLP
- **THEN** la ficha muestra "comprada en $25.000" y el total invertido la incluye

#### Scenario: Intercambio
- **WHEN** indico que la conseguí por intercambio a cambio de "Pikachu V"
- **THEN** la ficha muestra "intercambio por Pikachu V"
- **AND** no se guarda ningún precio, aunque se haya escrito uno

#### Scenario: Regalo o sobre
- **WHEN** indico que fue un regalo
- **THEN** la ficha muestra "regalo" y el total invertido no la incluye

## MODIFIED Requirements

### Requirement: Detalle de cada copia
El sistema SHALL permitir guardar, para cualquier copia registrada, su condición (NM, LP, MP, HP o dañada), gradeo y nota del gradeo, forma de adquisición, precio pagado con su moneda (CLP, USD, EUR o JPY), lo entregado a cambio, fecha, carpeta, página, bolsillo y notas, todos opcionales.

#### Scenario: Describir una copia
- **WHEN** tengo 2 copias sin detalles y describo una como Near Mint, PSA 10, comprada en 25.000 CLP
- **THEN** la ficha muestra "Copia 1: Near Mint (NM), PSA 10, comprada en $25.000"
- **AND** la otra copia sigue sin detalles

#### Scenario: Agregar una copia ya descrita
- **WHEN** todas mis copias tienen detalles y agrego otra con detalles
- **THEN** la cantidad aumenta en 1

#### Scenario: Datos inválidos
- **WHEN** intento guardar un precio negativo o una fecha que no existe
- **THEN** el sistema rechaza el cambio y conserva la copia anterior
