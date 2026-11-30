/** Must match `basePath` in next.config.ts. */
export const BASE_PATH = "/study";

/**
 * Prefix for plain <a href> / fetch URLs. next/link, redirect() and
 * router.push() add the basePath automatically; raw URLs do not.
 */
export function withBase(path: string): string {
  return `${BASE_PATH}${path}`;
}
