import Database from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { migrateToLatest as runMigrations } from "./migrations";
import type { DatabaseSchema } from "./schema";

export type * from "./schema";

// Reuse one connection across hot reloads in development.
const globalForDb = globalThis as unknown as {
  db?: Kysely<DatabaseSchema>;
};

export function getDb(): Kysely<DatabaseSchema> {
  globalForDb.db ??= new Kysely<DatabaseSchema>({
    dialect: new SqliteDialect({
      database: new Database(process.env.DATABASE_PATH ?? "app.db"),
    }),
  });
  return globalForDb.db;
}

// Runs at server startup from instrumentation.ts.
export async function migrateToLatest(): Promise<void> {
  await runMigrations(getDb());
}
