import { z } from "zod";

const BASE_URL = "https://api.tcgdex.net/v2";

const cardListSchema = z.array(z.object({ id: z.string() }));

const cardSchema = z.object({
  id: z.string(),
  localId: z.coerce.string(),
  name: z.string(),
  category: z.string(),
  image: z.string().nullish(),
  illustrator: z.string().nullish(),
  dexId: z.array(z.number()).nullish(),
  set: z.object({ id: z.string(), name: z.string() }),
  variants_detailed: z
    .array(
      z.object({
        variantId: z.string(),
        type: z.string(),
        size: z.string(),
        subtype: z.string().nullish(),
        foil: z.string().nullish(),
        stamp: z.array(z.string()).nullish(),
      }),
    )
    .min(1),
});

const setSchema = z.object({
  id: z.string(),
  name: z.string(),
  releaseDate: z.iso.date().optional(),
  serie: z.object({ id: z.string(), name: z.string() }),
});

export type TcgdexCard = z.infer<typeof cardSchema>;
export type TcgdexSet = z.infer<typeof setSchema>;

export type TcgdexClient = {
  searchByDexId(language: string, dexId: number): Promise<string[]>;
  searchByName(language: string, name: string): Promise<string[]>;
  /** Null si no existe en ese idioma. */
  card(language: string, id: string): Promise<TcgdexCard | null>;
  set(language: string, id: string): Promise<TcgdexSet | null>;
};

type Options = {
  fetch?: typeof fetch;
  concurrency?: number;
  retries?: number;
  /** Espera antes del primer reintento; se duplica en cada uno. */
  retryDelayMs?: number;
  timeoutMs?: number;
};

export function createTcgdexClient({
  fetch: request = fetch,
  concurrency = 8,
  retries = 3,
  retryDelayMs = 500,
  timeoutMs = 30_000,
}: Options = {}): TcgdexClient {
  const limit = createLimiter(concurrency);

  async function get<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
    for (let attempt = 0; ; attempt++) {
      const result = await attemptGet(path);
      if ("body" in result) {
        const parsed = schema.safeParse(result.body);
        if (parsed.success) return parsed.data;
        throw new Error(`TCGdex: respuesta inesperada en ${path}\n${z.prettifyError(parsed.error)}`);
      }
      if ("missing" in result) return null;
      if (!result.retryable || attempt >= retries) {
        throw new Error(`TCGdex: falló ${path}: ${result.reason}`);
      }
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs * 2 ** attempt));
    }
  }

  async function attemptGet(
    path: string,
  ): Promise<{ body: unknown } | { missing: true } | { retryable: boolean; reason: string }> {
    try {
      const response = await request(`${BASE_URL}/${path}`, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (response.status === 404) return { missing: true };
      if (!response.ok) {
        const retryable = response.status === 429 || response.status >= 500;
        return { retryable, reason: `HTTP ${response.status}` };
      }
      return { body: await response.json() };
    } catch (error) {
      return { retryable: true, reason: error instanceof Error ? error.message : String(error) };
    }
  }

  const search = async (language: string, query: Record<string, string>) => {
    const cards = await limit(() =>
      get(`${language}/cards?${new URLSearchParams(query)}`, cardListSchema),
    );
    return (cards ?? []).map((card) => card.id);
  };

  return {
    searchByDexId: (language, dexId) => search(language, { dexId: `eq:${dexId}` }),
    searchByName: (language, name) => search(language, { name }),
    card: (language, id) =>
      limit(() => get(`${language}/cards/${encodeURIComponent(id)}`, cardSchema)),
    set: (language, id) =>
      limit(() => get(`${language}/sets/${encodeURIComponent(id)}`, setSchema)),
  };
}

function createLimiter(max: number) {
  let active = 0;
  const waiting: (() => void)[] = [];
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (active >= max) await new Promise<void>((resolve) => waiting.push(resolve));
    else active++;
    try {
      return await task();
    } finally {
      // El turno pasa directo al siguiente, sin liberar el cupo.
      const next = waiting.shift();
      if (next) next();
      else active--;
    }
  };
}
