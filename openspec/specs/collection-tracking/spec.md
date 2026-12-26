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
