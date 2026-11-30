/**
 * Runs before `next dev`: if DATABASE_URL isn't set, starts the local
 * Postgres container (docker-compose.yml) and waits for it to be healthy,
 * then applies migrations.
 */
import { execFileSync } from "node:child_process";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ path: ".env", quiet: true });

if (!process.env.DATABASE_URL) {
  console.log("Starting local Postgres (docker compose)…");
  try {
    execFileSync("docker", ["compose", "up", "-d", "--wait"], {
      stdio: "inherit",
    });
  } catch {
    console.error(
      "\nCouldn't start the local database. Start Docker, or set DATABASE_URL in .env.local (e.g. a Neon dev branch).",
    );
    process.exit(1);
  }
}

await import("./db-migrate.mts");
