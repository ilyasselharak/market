/**
 * Fields a browser must never send to Better Auth. The role is also declared `input: false`
 * (convex/betterAuth/auth.ts); this guard is the second lock: a request that even tries is refused.
 * Pure function, unit-tested in tests/role-guard.test.ts.
 */
export const CLIENT_FORBIDDEN_FIELDS = ["role", "emailVerified", "banned"] as const;

/** Every path that writes user fields from the client. */
export const GUARDED_PATHS = ["/sign-up/email", "/update-user"] as const;

const isGuardedPath = (path: string) => GUARDED_PATHS.some((p) => path === p || path.startsWith(`${p}?`));

/** Returns the forbidden field found in the body, or null when the request may go on. */
export function forbiddenUserField(path: string, body: unknown): string | null {
  if (!isGuardedPath(path) || !body || typeof body !== "object") return null;
  const keys = Object.keys(body as Record<string, unknown>).map((k) => k.toLowerCase());
  for (const field of CLIENT_FORBIDDEN_FIELDS) if (keys.includes(field.toLowerCase())) return field;
  return null;
}

/** Origins allowed to call Better Auth: SITE_URL plus EXTRA_TRUSTED_ORIGINS (comma-separated). */
export function trustedOriginsFrom(siteUrl: string | undefined, extra: string | undefined): string[] {
  const list = [siteUrl ?? "", ...(extra ?? "").split(",")]
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter((o) => /^https?:\/\/[^/\s]+$/i.test(o));
  return [...new Set(list)];
}
