# Spec Delta

## ADDED Requirements

### Requirement: Detalle de cada copia
El sistema SHALL permitir guardar, para cualquier copia registrada, su condición (NM, LP, MP, HP o dañada), gradeo y nota del gradeo, precio de compra con su moneda (CLP, USD, EUR o JPY), fecha de compra, dónde está guardada y notas, todos opcionales.

#### Scenario: Describir una copia
- **WHEN** tengo 2 copias sin detalles y describo una como Near Mint, PSA 10, 25.000 CLP
- **THEN** la ficha muestra "Copia 1: Near Mint (NM), PSA 10, $25.000"
- **AND** la otra copia sigue sin detalles

#### Scenario: Agregar una copia ya descrita
- **WHEN** todas mis copias tienen detalles y agrego otra con detalles
- **THEN** la cantidad aumenta en 1

#### Scenario: Datos inválidos
- **WHEN** intento guardar un precio negativo o una fecha que no existe
- **THEN** el sistema rechaza el cambio y conserva la copia anterior

### Requirement: Copias con detalles protegidas
El sistema MUST impedir que bajar la cantidad elimine una copia con detalles, y SHALL permitir eliminar una copia concreta junto con sus detalles.

#### Scenario: Bajar la cantidad
- **WHEN** tengo 1 copia con detalles y bajo la cantidad a 0
- **THEN** el sistema lo impide, conserva la copia e indica que se quita con "Eliminar copia"

#### Scenario: Bajar sobre copias sin detalles
- **WHEN** tengo 3 copias, 1 con detalles, y bajo la cantidad a 1
- **THEN** quedan 1 copia y sus detalles

#### Scenario: Eliminar una copia
- **WHEN** elimino una copia con detalles
- **THEN** desaparecen sus detalles y la cantidad baja en 1

### Requirement: Lo invertido
El sistema SHALL mostrar en la colección la suma de los precios de compra registrados, separada por moneda, y cuántas copias tienen precio.

#### Scenario: Varias monedas
- **WHEN** tengo copias compradas por 10.000 CLP, 5.000 CLP y 12,50 USD, y una sin precio
- **THEN** veo "Invertido: $15.000 + US$12,50" y que 3 copias tienen precio

#### Scenario: Sin precios
- **WHEN** ninguna copia tiene precio
- **THEN** no se muestra el total invertido
