/**
 * Vercel build entry point (see vercel.json). On production deploys, applies
 * pending migrations before building so schema changes ship with the code.
 * Preview deploys skip migrations so they can't alter the production schema.
 *
 * Note: additive migrations are safe to apply before the new code goes live.
 * For a destructive one (dropping a column the running code still reads),
 * ship the code that stops using it first, then the migration.
 */
import { execFileSync } from "node:child_process";

const isProduction = process.env.VERCEL_ENV === "production";
const hasDatabase = Boolean(
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
);

if (isProduction && hasDatabase) {
  await import("./db-migrate.mts");
} else if (isProduction) {
  console.warn(
    "⚠ DATABASE_URL is not set: skipping migrations. Connect a Neon database in the Vercel project's Storage tab, then redeploy.",
  );
} else {
  console.log(`Skipping migrations (VERCEL_ENV=${process.env.VERCEL_ENV}).`);
}

execFileSync("pnpm", ["run", "build"], { stdio: "inherit" });
