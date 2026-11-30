import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { isNeonUrl, resolveDatabaseUrl } from "./local";
import * as schema from "./schema";

type DrizzleDb = ReturnType<typeof drizzleNeon<typeof schema>>;

/**
 * Runtime Drizzle client.
 *
 * - Neon (production): serverless HTTP driver, one request per query.
 * - Anything else (the local Docker Postgres, etc.): postgres.js.
 *
 * Both expose the same query builder. The neon-http driver has no
 * interactive transactions, so app code must not rely on `db.transaction`.
 */
function createDb(): DrizzleDb {
  const url = resolveDatabaseUrl();
  if (isNeonUrl(url)) {
    return drizzleNeon(neon(url), { schema });
  }
  // Reuse one pool across dev hot reloads.
  const g = globalThis as unknown as { __studySql?: postgres.Sql };
  g.__studySql ??= postgres(url, { max: 5 });
  return drizzlePostgres(g.__studySql, { schema }) as unknown as DrizzleDb;
}

let instance: DrizzleDb | undefined;

/**
 * Created on first use rather than at import, so `next build` (which imports
 * route modules to collect page data) doesn't need DATABASE_URL.
 */
export const db = new Proxy({} as DrizzleDb, {
  get(_target, prop) {
    instance ??= createDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
export type DB = DrizzleDb;
