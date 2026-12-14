import { connect, type Db } from "../src/db/client";

/** Ejecuta un comando con conexión a la base y código de salida 1 si falla. */
export async function run(command: (db: Db) => Promise<void>) {
  const { db, close } = connect();
  try {
    await command(db);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await close();
  }
}
