// Market Electro's own functions over the auth tables (called from the app via components.betterAuth.users.*).
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const publicUser = (u: { _id: string; name: string; email: string; phone?: string | null; role?: string | null; createdAt: number }) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone ?? null,
  role: u.role ?? "CUSTOMER",
  createdAt: u.createdAt,
});

export const list = query({
  args: { q: v.optional(v.string()) },
  handler: async (ctx, { q }) => {
    const users = await ctx.db.query("user").order("desc").take(2000);
    const needle = q?.trim().toLowerCase();
    return users
      .filter((u) => !needle || [u.name, u.email, u.phone ?? ""].some((f) => f.toLowerCase().includes(needle)))
      .map(publicUser);
  },
});

export const countByRole = query({
  args: { role: v.string() },
  handler: async (ctx, { role }) => (await ctx.db.query("user").withIndex("role", (q) => q.eq("role", role)).collect()).length,
});

export const getById = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const nid = ctx.db.normalizeId("user", id);
    const u = nid ? await ctx.db.get(nid) : null;
    return u ? publicUser(u) : null;
  },
});

export const getByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const u = await ctx.db.query("user").withIndex("email_name", (q) => q.eq("email", email.toLowerCase())).first();
    return u ? publicUser(u) : null;
  },
});

/** Changes a role and signs the user out everywhere so it applies immediately. */
export const setRole = mutation({
  args: { id: v.string(), role: v.string() },
  handler: async (ctx, { id, role }) => {
    const nid = ctx.db.normalizeId("user", id);
    if (!nid || !(await ctx.db.get(nid))) throw new Error("Utilisateur introuvable");
    await ctx.db.patch(nid, { role, updatedAt: Date.now() });
    for (const s of await ctx.db.query("session").withIndex("userId", (q) => q.eq("userId", id)).collect()) await ctx.db.delete(s._id);
  },
});

const MAX_ATTEMPTS = 10;
const ATTEMPT_WINDOW = 15 * 60_000;

/** Counts one sign-in attempt before the password is checked. False = too many for this e-mail. */
export const countSignIn = mutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const now = Date.now();
    for (const old of await ctx.db.query("signInAttempts").withIndex("resetAt", (q) => q.lt("resetAt", now)).take(5)) await ctx.db.delete(old._id);
    const row = await ctx.db.query("signInAttempts").withIndex("email", (q) => q.eq("email", email)).first();
    if (!row || row.resetAt < now) {
      await ctx.db.insert("signInAttempts", { email, count: 1, resetAt: now + ATTEMPT_WINDOW });
      return true;
    }
    if (row.count >= MAX_ATTEMPTS) return false;
    await ctx.db.patch(row._id, { count: row.count + 1 });
    return true;
  },
});

/** A correct password clears the counter of that e-mail. */
export const clearSignIn = mutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    for (const row of await ctx.db.query("signInAttempts").withIndex("email", (q) => q.eq("email", email)).collect()) await ctx.db.delete(row._id);
  },
});

/** Limits automated account creation: at most 30 new accounts per hour for the whole shop. */
export const signUpAllowed = query({
  args: {},
  handler: async (ctx) => {
    const latest = await ctx.db.query("user").order("desc").take(30);
    return latest.length < 30 || latest[29]._creationTime < Date.now() - 60 * 60_000;
  },
});
