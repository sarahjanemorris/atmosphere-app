import type { Kysely } from "kysely";
import { Migrator, type Migration } from "kysely/migration";

export const migrations: Record<string, Migration> = {
  "001": {
    async up(db: Kysely<unknown>) {
      await db.schema
        .createTable("auth_state")
        .addColumn("key", "text", (col) => col.primaryKey())
        .addColumn("state", "text", (col) => col.notNull())
        .execute();

      await db.schema
        .createTable("auth_session")
        .addColumn("key", "text", (col) => col.primaryKey())
        .addColumn("session", "text", (col) => col.notNull())
        .execute();
    },
    async down(db: Kysely<unknown>) {
      await db.schema.dropTable("auth_session").execute();
      await db.schema.dropTable("auth_state").execute();
    },
  },
  "002": {
    async up(db: Kysely<unknown>) {
      await db.schema
        .createTable("account")
        .addColumn("did", "text", (col) => col.primaryKey())
        .addColumn("handle", "text", (col) => col.notNull())
        .addColumn("active", "integer", (col) => col.notNull().defaultTo(1))
        .execute();

      await db.schema
        .createTable("status")
        .addColumn("uri", "text", (col) => col.primaryKey())
        .addColumn("authorDid", "text", (col) => col.notNull())
        .addColumn("status", "text", (col) => col.notNull())
        .addColumn("createdAt", "text", (col) => col.notNull())
        .addColumn("indexedAt", "text", (col) => col.notNull())
        .addColumn("current", "integer", (col) => col.notNull().defaultTo(0))
        .execute();

      await db.schema
        .createIndex("status_current_idx")
        .on("status")
        .columns(["current", "indexedAt"])
        .execute();
    },
    async down(db: Kysely<unknown>) {
      await db.schema.dropIndex("status_current_idx").on("status").execute();
      await db.schema.dropTable("status").execute();
      await db.schema.dropTable("account").execute();
    },
  },
  "003": {
    async up(db: Kysely<unknown>) {
      // Whether to show the status in the user's Bluesky display name, and
      // which emoji the app last added there (so it can be replaced).
      await db.schema
        .createTable("profile_sync")
        .addColumn("did", "text", (col) => col.primaryKey())
        .addColumn("enabled", "integer", (col) => col.notNull().defaultTo(0))
        .addColumn("emoji", "text")
        .execute();
    },
    async down(db: Kysely<unknown>) {
      await db.schema.dropTable("profile_sync").execute();
    },
  },
  "004": {
    async up(db: Kysely<unknown>) {
      // Whether to post status changes to Bluesky, and whether to add a quote.
      await db.schema
        .createTable("post_settings")
        .addColumn("did", "text", (col) => col.primaryKey())
        .addColumn("postStatus", "integer", (col) => col.notNull().defaultTo(0))
        .addColumn("includeQuote", "integer", (col) => col.notNull().defaultTo(0))
        .execute();
    },
    async down(db: Kysely<unknown>) {
      await db.schema.dropTable("post_settings").execute();
    },
  },
  "005": {
    async up(db: Kysely<unknown>) {
      // Quotes collected from ZenQuotes, so themed matching has more to pick
      // from than one batch. See lib/quotes.ts.
      await db.schema
        .createTable("quote")
        .addColumn("text", "text", (col) => col.primaryKey())
        .addColumn("author", "text", (col) => col.notNull())
        .addColumn("addedAt", "text", (col) => col.notNull())
        .execute();
    },
    async down(db: Kysely<unknown>) {
      await db.schema.dropTable("quote").execute();
    },
  },
  "006": {
    async up(db: Kysely<unknown>) {
      // "Add a link so friends can try the app", on unless turned off.
      await db.schema
        .alterTable("post_settings")
        .addColumn("includeLink", "integer", (col) => col.notNull().defaultTo(1))
        .execute();
    },
    async down(db: Kysely<unknown>) {
      await db.schema.alterTable("post_settings").dropColumn("includeLink").execute();
    },
  },
};

export async function migrateToLatest(db: Kysely<any>): Promise<void> {
  const migrator = new Migrator({
    db,
    provider: { getMigrations: async () => migrations },
  });
  const { error } = await migrator.migrateToLatest();
  if (error) throw error;
}
