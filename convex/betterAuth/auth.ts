import { createClient } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import type { GenericCtx } from "@convex-dev/better-auth/utils";
import type { BetterAuthOptions } from "better-auth";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getIP } from "better-auth/api";
import { components } from "../_generated/api";
import type { DataModel } from "../_generated/dataModel";
import authConfig from "../auth.config";
import schema from "./schema";
import { forbiddenUserField, trustedOriginsFrom } from "../lib/roleGuard";

export const authComponent = createClient<DataModel, typeof schema>(components.betterAuth, {
  local: { schema },
  verbose: false,
});

const emailOf = (body: unknown) => String((body as { email?: unknown } | undefined)?.email ?? "").trim().toLowerCase().slice(0, 200);
const tooMany = () => new APIError("TOO_MANY_REQUESTS", { message: "Trop de tentatives. Réessayez dans 15 minutes. / محاولات كثيرة. أعد المحاولة بعد 15 دقيقة." });

/**
 * Per-account protection, independent of the caller's IP address (a header that anyone calling
 * Convex directly can invent): 10 sign-in attempts per e-mail per 15 minutes, 30 sign-ups per hour.
 */
const guard = (ctx: GenericCtx<DataModel>) => ({
  before: createAuthMiddleware(async (c) => {
    // The role (and other server-only fields) can never come from the browser.
    const forbidden = forbiddenUserField(c.path, c.body);
    if (forbidden) throw new APIError("FORBIDDEN", { message: `Champ non autorisé : ${forbidden}` });
    if (c.path === "/sign-up/email" || c.path === "/update-user") {
      // Better Auth has no maximum length: huge names would make the admin user list unreadable.
      if (Object.values((c.body ?? {}) as Record<string, unknown>).some((x) => typeof x === "string" && x.length > 200)) throw new APIError("BAD_REQUEST", { message: "Champ trop long" });
    }
    if (!("runMutation" in ctx)) return;
    if (c.path === "/sign-in/email" && !(await ctx.runMutation(components.betterAuth.users.countSignIn, { email: emailOf(c.body) }))) throw tooMany();
    if (c.path === "/sign-up/email" && !(await ctx.runQuery(components.betterAuth.users.signUpAllowed, {}))) throw tooMany();
  }),
  after: createAuthMiddleware(async (c) => {
    if (c.path === "/sign-in/email" && c.context.newSession && "runMutation" in ctx) await ctx.runMutation(components.betterAuth.users.clearSignIn, { email: emailOf(c.body) });
  }),
});

export const createAuthOptions = (ctx: GenericCtx<DataModel>) =>
  ({
    appName: "Market Electro",
    baseURL: process.env.SITE_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    // SITE_URL must be the real public domain in production (https://www.…): with localhost left
    // there, the browser's Origin is refused and nobody can sign up. Extra origins (www and bare
    // domain, a preview URL) go in EXTRA_TRUSTED_ORIGINS, comma-separated.
    trustedOrigins: trustedOriginsFrom(process.env.SITE_URL, process.env.EXTRA_TRUSTED_ORIGINS),
    database: authComponent.adapter(ctx),
    emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
    user: {
      additionalFields: {
        // input: false → a client can never choose its own role at sign-up.
        role: { type: "string", required: false, defaultValue: "CUSTOMER", input: false },
        phone: { type: "string", required: false, input: false },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    // Stored in the database: a Convex function keeps no memory between two requests, so the default
    // in-memory counter never limits anything. Requests without a usable client address are not
    // counted here (they would all share one counter, and anybody could lock everybody out).
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 30,
      customRules: { "/get-session": false, "/convex/**": false, "/**": (req, rule) => (getIP(req, {}) ? rule : false) },
    },
    hooks: guard(ctx),
    plugins: [convex({ authConfig })],
  }) satisfies BetterAuthOptions;

// For the Better Auth CLI.
export const options = createAuthOptions({} as GenericCtx<DataModel>);

export const createAuth = (ctx: GenericCtx<DataModel>) => betterAuth(createAuthOptions(ctx));
