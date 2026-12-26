# Spec Delta

## ADDED Requirements

### Requirement: Ilustrador de cada carta
El sistema SHALL guardar el ilustrador de cada carta a partir de TCGdex y de una columna opcional del CSV, permitir corregirlo a mano y mostrarlo en la ficha de la carta.

#### Scenario: Importar el ilustrador
- **WHEN** TCGdex indica el ilustrador en cualquiera de los idiomas de una carta
- **THEN** la carta queda con ese ilustrador
- **AND** la ficha muestra "Ilustración de" seguido del nombre

#### Scenario: CSV sin la columna
- **WHEN** importo un CSV que no tiene la columna `illustrator`
- **THEN** la importación funciona y no cambia ningún ilustrador

#### Scenario: Ilustradores distintos en el CSV
- **WHEN** dos filas de la misma carta indican ilustradores distintos
- **THEN** el CSV se rechaza indicando la fila

#### Scenario: Corrección manual
- **WHEN** corrijo el ilustrador de una carta y repito ambas importaciones
- **THEN** se conserva mi corrección

#### Scenario: Quitar el ilustrador
- **WHEN** dejo vacío el ilustrador al corregir la carta
- **THEN** la carta queda sin ilustrador

### Requirement: Imágenes propias
El sistema SHALL mostrar, con prioridad sobre la de la fuente, la imagen guardada en una carpeta local privada para una carta, expansión, número e idioma, y servir solo las imágenes de esa carpeta.

#### Scenario: Imagen propia
- **WHEN** la carpeta tiene una imagen para una edición que también tiene imagen en TCGdex
- **THEN** se muestra la imagen de la carpeta

#### Scenario: Formatos admitidos
- **WHEN** la imagen de la carpeta es PNG, JPG, WebP o AVIF
- **THEN** se muestra

#### Scenario: Archivo inexistente
- **WHEN** se pide una imagen que no está en la carpeta, o una ruta fuera de ella
- **THEN** la respuesta es "no encontrado"

### Requirement: Imagen de otro idioma
El sistema SHALL mostrar la imagen de otro idioma de la misma carta cuando falta la del idioma mostrado o no carga, indicando de qué idioma es.

#### Scenario: Falta la imagen del idioma
- **WHEN** una edición en español no tiene imagen y la inglesa sí
- **THEN** se muestra la inglesa con el aviso "Imagen en inglés"

#### Scenario: La imagen no carga
- **WHEN** la imagen del idioma mostrado da error al cargar
- **THEN** se muestra la de otro idioma con el aviso correspondiente

## MODIFIED Requirements

### Requirement: Filtros del catálogo
El sistema SHALL permitir filtrar por región, serie, expansión, idioma y estado de posesión, combinando los filtros entre sí. Los estados son "Las tengo", "Me faltan", "Repetidas" y "En deseos".

#### Scenario: Filtrar por región
- **WHEN** elijo la región China
- **THEN** solo veo cartas de esa región
- **AND** los filtros de serie y expansión solo ofrecen opciones de esa región

#### Scenario: Filtrar por serie
- **WHEN** elijo la serie "Sword & Shield"
- **THEN** solo veo cartas de esa serie
- **AND** el filtro de expansión solo ofrece expansiones de esa serie

#### Scenario: Cambiar de serie con una expansión elegida
- **WHEN** tengo elegida "Evolving Skies" y cambio a una serie que no la contiene
- **THEN** el filtro de expansión se limpia

#### Scenario: Combinar filtros
- **WHEN** elijo una expansión y el estado "Me faltan"
- **THEN** solo veo los elementos de esa expansión que no tengo

#### Scenario: Repetidas en cartas distintas
- **WHEN** en "Cartas distintas" tengo una copia en inglés y otra en español de la misma variante, y elijo "Repetidas"
- **THEN** veo esa variante

#### Scenario: Repetidas en todos los idiomas
- **WHEN** en "Todos los idiomas" elijo "Repetidas"
- **THEN** veo solo las impresiones de las que tengo 2 o más copias

#### Scenario: Sin resultados
- **WHEN** ningún elemento cumple los filtros
- **THEN** veo un mensaje que lo indica y una opción para limpiar los filtros

### Requirement: Presentación de cada carta
El sistema SHALL mostrar la imagen, el nombre, la región, la expansión, el número, el idioma y la variante de cada elemento.

#### Scenario: Carta sin imagen
- **WHEN** ninguna fuente tiene imagen de la carta en ningún idioma
- **THEN** se muestra un marcador con el nombre, la expansión y el número
