// Valores de compose.yaml: credenciales locales, sin uso fuera de este equipo.
const LOCAL = "postgres://poke:poke@127.0.0.1:5433";

export const databaseUrl = () =>
  process.env.DATABASE_URL ?? `${LOCAL}/poke_nitsu`;

export function testDatabaseUrl() {
  const url = process.env.TEST_DATABASE_URL ?? `${LOCAL}/poke_nitsu_test`;
  // Las pruebas vacían las tablas: nunca deben apuntar a la colección real.
  if (!new URL(url).pathname.endsWith("_test")) {
    throw new Error("TEST_DATABASE_URL debe apuntar a una base terminada en _test");
  }
  return url;
}
