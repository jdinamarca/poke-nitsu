# card-catalog Specification

## Purpose

Mantiene un catálogo local de las cartas físicas de Eevee, con sus regiones, series, expansiones, idiomas y variantes, y permite completarlo, corregirlo y explorarlo.

## Requirements

### Requirement: Importación del catálogo
El sistema SHALL importar desde TCGdex las cartas de Eevee en todos los idiomas que la fuente ofrezca, con su serie, expansión, número, nombre, imagen y variantes.

#### Scenario: Primera importación
- **WHEN** se ejecuta la importación con el catálogo vacío
- **THEN** el catálogo contiene las cartas de Eevee con sus idiomas y variantes
- **AND** se informa cuántas cartas e impresiones se agregaron por idioma

#### Scenario: Carta sin número de Pokédex en la fuente
- **WHEN** una carta de Pokémon se llama Eevee pero la fuente no indica su número de Pokédex
- **THEN** la carta se importa igualmente

#### Scenario: Carta sin edición en inglés
- **WHEN** una carta occidental existe en francés pero no en inglés
- **THEN** la carta se importa con los idiomas disponibles

### Requirement: Alcance del catálogo
El sistema MUST incluir solo cartas físicas de tipo Pokémon en las que aparezca Eevee como Pokémon de la carta.

#### Scenario: Carta digital
- **WHEN** la fuente devuelve una carta de Pokémon TCG Pocket
- **THEN** la carta no se agrega al catálogo

#### Scenario: Carta de Entrenador
- **WHEN** la fuente devuelve "Eevee Bag"
- **THEN** la carta no se agrega al catálogo

#### Scenario: Carta compartida con otro Pokémon
- **WHEN** la fuente devuelve "Eevee & Snorlax GX"
- **THEN** la carta se agrega al catálogo

### Requirement: Regiones
El sistema SHALL asignar cada carta a una región: Internacional, Japón o China, donde China corresponde a las ediciones en chino simplificado.

#### Scenario: Chino tradicional
- **WHEN** una carta comparte expansión y número entre japonés y chino tradicional
- **THEN** es una sola carta de la región Japón con dos idiomas

#### Scenario: Chino simplificado
- **WHEN** una carta existe en chino simplificado
- **THEN** es una carta propia de la región China

### Requirement: Importación desde CSV
El sistema SHALL importar un archivo CSV local que agregue cartas, idiomas y variantes, o indique qué variantes no cuentan.

#### Scenario: Agregar una variante
- **WHEN** el CSV indica una variante reverse de una carta existente que no la tiene
- **THEN** la variante se agrega a esa carta sin duplicarla
- **AND** existe solo en los idiomas que indica el CSV

#### Scenario: Agregar una carta
- **WHEN** el CSV contiene una carta que no está en el catálogo
- **THEN** se agregan la carta, su expansión y su serie si no existen

#### Scenario: Variante genérica reemplazada por códigos
- **WHEN** el CSV agrega tres códigos e-Reader y marca la variante normal de esa carta como no contable
- **THEN** la carta aporta los tres códigos y no la variante normal

#### Scenario: Archivo con errores
- **WHEN** alguna fila del CSV es inválida
- **THEN** no se aplica ninguna fila
- **AND** se informa el número de cada fila inválida y su problema

### Requirement: Variantes con código e-Reader
El sistema SHALL tratar cada código e-Reader de una carta como una variante propia, combinable con la 1.ª edición.

#### Scenario: Mismo código en dos tiradas
- **WHEN** el código `8B2-AZA-C66` existe en 1.ª edición y en edición ilimitada
- **THEN** la carta tiene dos variantes con ese código

### Requirement: Variantes por patrón
El sistema SHALL tratar cada patrón de acabado de una carta como una variante propia.

#### Scenario: Patrones de una misma carta
- **WHEN** una carta existe en normal, reverse, reverse con patrón Poké Ball y reverse con patrón Master Ball
- **THEN** tiene cuatro variantes y aporta cuatro elementos a "Cartas distintas"

### Requirement: Variantes por sello o sticker
El sistema SHALL tratar cada sello o sticker distinto de una carta como una variante propia, separada de la versión sin marca.

#### Scenario: Carta con sello
- **WHEN** una carta existe sin marca y con el sello de su expansión
- **THEN** tiene dos variantes

#### Scenario: Carta con sticker
- **WHEN** una carta existe sin marca, con un sello y con un sticker
- **THEN** tiene tres variantes

### Requirement: Edición manual del catálogo
El sistema SHALL permitir agregar y corregir cartas, idiomas y variantes desde la aplicación.

#### Scenario: Agregar una variante faltante
- **WHEN** agrego una variante a una carta e indico sus idiomas
- **THEN** aparece en el master set como faltante

#### Scenario: Elemento repetido
- **WHEN** intento agregar una carta o variante que ya existe
- **THEN** el sistema lo rechaza e indica el elemento existente

#### Scenario: Eliminar un elemento agregado a mano
- **WHEN** elimino una variante agregada a mano que no tiene copias
- **THEN** desaparece del catálogo

#### Scenario: Eliminar un elemento con copias
- **WHEN** intento eliminar una variante que tiene copias registradas
- **THEN** el sistema lo impide y ofrece excluirla

### Requirement: Prioridad entre fuentes
El sistema MUST conservar las correcciones manuales por sobre el CSV, y los datos del CSV por sobre los de TCGdex, en cualquier orden de importación.

#### Scenario: Reimportar después de corregir
- **WHEN** corrijo a mano el nombre de una carta y repito ambas importaciones
- **THEN** se conserva mi corrección

### Requirement: Diferencias entre fuentes
El sistema SHALL informar las cartas en las que TCGdex y el CSV indican variantes distintas, para poder revisarlas.

#### Scenario: Acabado contradictorio
- **WHEN** TCGdex indica solo "normal" y el CSV solo "holo" para la misma carta
- **THEN** la carta aparece en el informe con las variantes de cada fuente

### Requirement: Importación repetible
El sistema SHALL permitir repetir cualquier importación sin duplicar cartas ni alterar las copias registradas o las exclusiones hechas en la aplicación.

#### Scenario: Segunda importación
- **WHEN** se repite la importación sin cambios en la fuente
- **THEN** el número de cartas e impresiones no cambia
- **AND** se conservan las copias y las exclusiones

#### Scenario: Carta retirada de la fuente
- **WHEN** una carta del catálogo ya no aparece en la fuente
- **THEN** la carta se conserva y la importación informa la diferencia

### Requirement: Fallo de importación
El sistema MUST conservar intacto el catálogo anterior cuando la importación no pueda completarse.

#### Scenario: Fuente no disponible
- **WHEN** la fuente deja de responder durante la importación
- **THEN** la importación termina con un error que indica la causa
- **AND** el catálogo queda como estaba

### Requirement: Filtros del catálogo
El sistema SHALL permitir filtrar por región, serie, expansión, idioma y estado de posesión, combinando los filtros entre sí.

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

#### Scenario: Sin resultados
- **WHEN** ningún elemento cumple los filtros
- **THEN** veo un mensaje que lo indica y una opción para limpiar los filtros

### Requirement: Filtros compartibles
El sistema SHALL conservar en la dirección de la página el master set y los filtros elegidos.

#### Scenario: Recargar la página
- **WHEN** recargo la página con filtros aplicados
- **THEN** veo el mismo master set y los mismos filtros

### Requirement: Presentación de cada carta
El sistema SHALL mostrar la imagen, el nombre, la región, la expansión, el número, el idioma y la variante de cada elemento.

#### Scenario: Carta sin imagen
- **WHEN** la fuente no tiene imagen para esa edición
- **THEN** se muestra un marcador con el nombre, la expansión y el número
