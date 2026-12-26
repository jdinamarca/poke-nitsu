# wishlist Specification

## Purpose
Registra las impresiones que quiero conseguir, con su prioridad y el precio que estoy dispuesto a pagar, y facilita buscar su precio en tiendas.

## Requirements

### Requirement: Lista de deseos por impresión
El sistema SHALL permitir agregar y quitar de la lista de deseos cada impresión (carta, variante e idioma), desde el recuadro de la colección y desde la ficha de la carta.

#### Scenario: Marcar con la estrella
- **WHEN** presiono la estrella de una carta que no está en la lista
- **THEN** queda en la lista de deseos con prioridad media
- **AND** el recuadro indica "Deseada, prioridad media"

#### Scenario: Quitar de la lista
- **WHEN** presiono la estrella de una carta deseada, o "Quitar de deseos" en la ficha
- **THEN** deja de estar en la lista

#### Scenario: Error al guardar
- **WHEN** la base de datos no está disponible al marcar la estrella
- **THEN** veo un error y la estrella vuelve a su estado anterior

### Requirement: Detalle del deseo
El sistema SHALL permitir indicar para cada deseo una prioridad (alta, media o baja), un precio máximo opcional con su moneda (CLP, USD, EUR o JPY) y una nota.

#### Scenario: Editar el deseo
- **WHEN** fijo prioridad alta y un máximo de 20.000 CLP
- **THEN** la ficha y el recuadro muestran "prioridad alta, hasta $20.000"

#### Scenario: Datos inválidos
- **WHEN** intento guardar una prioridad fuera de rango o un precio negativo
- **THEN** el sistema rechaza el cambio y conserva el deseo anterior

### Requirement: Filtro de deseos
El sistema SHALL ofrecer en el filtro de estado la opción "En deseos", que muestra solo los elementos de la lista de deseos.

#### Scenario: Ver solo deseadas
- **WHEN** elijo el estado "En deseos"
- **THEN** veo solo los elementos cuya impresión mostrada está en la lista de deseos

#### Scenario: Idioma deseado en cartas distintas
- **WHEN** en "Cartas distintas" deseo la impresión en español de una carta que se muestra en inglés
- **THEN** el recuadro de esa carta muestra la impresión en español

#### Scenario: Lista vacía
- **WHEN** elijo "En deseos" y ningún elemento de la selección está en la lista
- **THEN** veo un mensaje que lo indica y cómo agregar cartas con la estrella

### Requirement: Búsqueda de precio
El sistema SHALL ofrecer en la ficha de cada carta enlaces de búsqueda en TCGplayer y Cardmarket, sin guardar precios.

#### Scenario: Carta japonesa
- **WHEN** abro la ficha de una carta de la región Japón
- **THEN** el enlace de TCGplayer busca en su sección de cartas japonesas

#### Scenario: Abrir una tienda
- **WHEN** elijo uno de los enlaces
- **THEN** se abre la búsqueda de la tienda en otra pestaña, con el nombre y la expansión de la carta
