import "server-only";
import { connect, type Db } from "./client";

// En desarrollo los módulos se recargan: se reutiliza la conexión en vez de abrir otra.
const shared = globalThis as unknown as { pokeNitsuDb?: Db };

export const getDb = () => (shared.pokeNitsuDb ??= connect().db);
