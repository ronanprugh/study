/**
 * Apply pending Drizzle migrations from ./db/migrations to DATABASE_URL, or
 * to the local Postgres container when DATABASE_URL is empty.
 */
import { config as loadEnv } from "dotenv";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { resolveDatabaseUrl } from "../db/local.ts";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ path: ".env", quiet: true });

async function main(): Promise<void> {
  // Neon's Vercel integration also provides a direct (non-pooled) URL, which
  // is the safer choice for DDL.
  const url = process.env.DATABASE_URL_UNPOOLED || resolveDatabaseUrl();
  // `max: 1`: the migrator wants one connection and serialized DDL.
  const client = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle(client), { migrationsFolder: "./db/migrations" });
  } finally {
    await client.end();
  }
  console.log(
    `Migrations applied to ${process.env.DATABASE_URL ? "DATABASE_URL" : "the local database"}.`,
  );
}

await main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
