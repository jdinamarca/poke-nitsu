# Design

## Context

La importación de TCGdex descubre cartas por número de Pokédex y por nombre, y descarta las que no se llaman Eevee o no son de tipo Pokémon. Los cameos no se pueden descubrir así: ninguna fuente indica qué Pokémon aparecen en una ilustración. Motivación y alcance: ver proposal.md.

## Goals / Non-Goals

**Goals:**
- Agregar cameos confirmados sin abrir la puerta a falsos positivos.
- Mantener intacto el progreso del master set de Eevee si no se piden los cameos.

**Non-Goals:**
- Detectar cameos automáticamente.
- Agregar jumbos o cameos que no estén en TCGdex: se agregan a mano o por CSV.

## Decisions

1. **Lista curada en el código.** `src/catalog/tcgdex/cameos.ts` lista los ID de TCGdex por grupo de idiomas. Solo entra una carta cuya ilustración se revisó y muestra a Eevee. Es información pública, así que puede ir en git, a diferencia del CSV privado. Alternativa descartada: buscar por texto o por ilustrador, que daría falsos positivos.
2. **Marca por carta, no por variante.** `cards.cameo` es un booleano: la ilustración es de la carta, y todas sus variantes e idiomas la comparten.
3. **La marca solo se agrega.** Una importación puede marcar una carta como cameo, pero nunca desmarcarla. Así ninguna fuente borra una marca puesta por otra o a mano. Para que una carta deje de contar se excluye, como cualquier otra.
4. **Modo de cameos como filtro.** Se agrega a los filtros (`?cameos=con` o `?cameos=solo`) y se aplica antes de calcular el progreso general y el de la selección. Por defecto excluye los cameos. Así el porcentaje de Eevee no cambia al incorporarlos.
5. **Jumbos sin cambios.** TCGdex ya informa el tamaño jumbo como variante, y la importación lo guarda. Las jumbos de la guía de Elite Fourum que faltan (Pokémon Town coreana, BW-P y SM-P japonesas) no están en TCGdex ni se pudieron ver: quedan como pendientes para agregar a mano.

## Risks / Trade-offs

- [La lista curada queda corta] → Crece de a poco. Los cameos que falten se agregan a mano con la casilla "Cameo" o por CSV.
- [Un ID de TCGdex cambia] → La importación ya informa las variantes que desaparecen de la fuente, y las conserva.
