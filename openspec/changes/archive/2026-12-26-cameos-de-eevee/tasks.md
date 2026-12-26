# Tasks

## 1. Datos

- [x] 1.1 Agregar `cards.cameo` con su migración; verificar que se aplica sobre la base de pruebas y que las pruebas existentes pasan
- [x] 1.2 Importar desde TCGdex la lista curada de cameos sin exigir el nombre Eevee, con la marca que solo se agrega; verificar con pruebas que entra un cameo de la lista, que otra carta ajena sigue fuera y que la marca no se pierde al reimportar
- [x] 1.3 Leer la columna opcional `cameo` del CSV y la casilla "Cameo" al agregar una carta; verificar con pruebas ambos casos y un CSV sin la columna

## 2. Master sets e interfaz

- [x] 2.1 Aplicar el modo de cameos (sin, con, solo) a la lista y al progreso, y conservarlo en la dirección; verificar con pruebas de selección y de ida y vuelta por la dirección
- [x] 2.2 Mostrar el control "Cameos", la marca de cameo en el recuadro y en la ficha, y la palabra "cameo" en la búsqueda; verificar en el navegador en escritorio y celular
- [x] 2.3 Documentar en el README los cameos y la columna `cameo`; verificar que el README los describe

## 3. Catálogo real

- [x] 3.1 Respaldar la base y ejecutar la importación de TCGdex; verificar que entran los cameos curados y que no cambian las demás cartas ni la colección
