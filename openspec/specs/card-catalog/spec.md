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

### Requirement: Filtros compartibles
El sistema SHALL conservar en la dirección de la página el master set y los filtros elegidos.

#### Scenario: Recargar la página
- **WHEN** recargo la página con filtros aplicados
- **THEN** veo el mismo master set y los mismos filtros

### Requirement: Presentación de cada carta
El sistema SHALL mostrar la imagen, el nombre, la región, la expansión, el número, el idioma y la variante de cada elemento.

#### Scenario: Carta sin imagen
- **WHEN** ninguna fuente tiene imagen de la carta en ningún idioma
- **THEN** se muestra un marcador con el nombre, la expansión y el número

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
