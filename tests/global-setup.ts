import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { connect } from "../src/db/client";
import { testDatabaseUrl } from "../src/db/config";

/** Cada ejecución aplica las migraciones sobre una base vacía. */
export default async function setup() {
  const { db, close } = connect(testDatabaseUrl());
  try {
    await db.execute(sql`drop schema if exists public cascade`);
    await db.execute(sql`drop schema if exists drizzle cascade`);
    await db.execute(sql`create schema public`);
    await migrate(db, { migrationsFolder: "./drizzle" });
  } finally {
    await close();
  }
}
