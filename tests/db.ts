import { sql } from "drizzle-orm";
import { afterAll, beforeEach } from "vitest";
import { connect } from "@/db/client";
import { testDatabaseUrl } from "@/db/config";

export function setupTestDb() {
  const { db, close } = connect(testDatabaseUrl());
  beforeEach(async () => {
    await db.execute(sql`truncate series restart identity cascade`);
  });
  afterAll(close);
  return db;
}
