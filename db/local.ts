/**
 * Local development database: the Postgres container in docker-compose.yml,
 * used whenever DATABASE_URL is empty outside production.
 */
export const LOCAL_DATABASE_URL =
  "postgres://postgres:postgres@127.0.0.1:5433/study";

export function resolveDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (url) return url;
  if (process.env.NODE_ENV === "production" && !process.env.CI) {
    throw new Error("DATABASE_URL must be set in production.");
  }
  return LOCAL_DATABASE_URL;
}

/** Neon's serverless HTTP driver only works against Neon itself. */
export function isNeonUrl(url: string): boolean {
  try {
    return new URL(url).hostname.endsWith(".neon.tech");
  } catch {
    return false;
  }
}
