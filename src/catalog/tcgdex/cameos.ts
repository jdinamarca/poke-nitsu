import type { LanguageGroup } from "./languages";

/**
 * Cartas de TCGdex en cuya ilustración aparece Eevee sin ser el Pokémon de la carta.
 * Solo entra una carta cuya ilustración se revisó (2026-12-26).
 */
export const CAMEOS: Record<LanguageGroup, string[]> = {
  western: [
    "basep-49", // Snorlax, Wizards Black Star Promos: Eevee dormido junto a Snorlax
    "hgss2-8", // Shaymin, Unleashed
    "g1-RC21", // Sylveon EX, Generations
    "g1-RC32", // Sylveon EX, Generations (full art)
    "sm11-88", // Munna, Unified Minds
    "swsh7-209", // Glaceon VMAX, Evolving Skies (alternativa)
    "swsh7-212", // Sylveon VMAX, Evolving Skies (alternativa)
    "30th-148", // Greninja ex, 30th Celebration
    "30th-150", // Pikachu ex, 30th Celebration
  ],
  asian: [
    "SM10a-017", // Munna, GG End: misma ilustración que sm11-88
  ],
};

export const isCameo = (id: string) => Object.values(CAMEOS).some((ids) => ids.includes(id));
