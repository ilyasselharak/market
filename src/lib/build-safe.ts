import "server-only";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { connection } from "next/server";
import { logger } from "@/lib/logger";

/** True while `next build` prerenders pages (not at request time, not during ISR refreshes). */
export const isBuilding = () => process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD;

/** Logged once per read and build worker: the same failure repeats for every page and language. */
const reported = new Set<string>();

/**
 * During `next build`, a failed Convex read must not fail the deployment: the build can run before the
 * Convex functions are pushed (first deploy, `npx convex deploy --cmd` builds first) or against a
 * deployment that is still empty. `connection()` then stops the prerender, so the page is rendered on
 * request instead of being frozen with missing data. Must be called outside `unstable_cache`.
 */
async function bailOutOfPrerender(what: string, err: unknown) {
  if (!reported.has(what)) {
    reported.add(what);
    logger.warn(`${what}: Convex unavailable during the build, the page will be rendered on request`, { err: String(err) });
  }
  await connection();
}

/** Public read that keeps its normal behaviour at runtime (errors propagate), and never fails the build. */
export function buildSafe<A extends unknown[], R>(what: string, read: (...args: A) => Promise<R>) {
  return async (...args: A): Promise<R> => {
    try {
      return await read(...args);
    } catch (err) {
      if (isBuilding()) await bailOutOfPrerender(what, err);
      throw err;
    }
  };
}

/** Public read that never throws: logs server-side and returns the defaults (not cached, so the next request retries). */
export function withDefaults<A extends unknown[], R>(what: string, read: (...args: A) => Promise<R>, defaults: () => R) {
  return async (...args: A): Promise<R> => {
    try {
      return await read(...args);
    } catch (err) {
      if (isBuilding()) await bailOutOfPrerender(what, err);
      else logger.error(`${what} unavailable, using defaults`, { err });
      return defaults();
    }
  };
}
