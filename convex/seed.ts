import { v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation } from "./_generated/server";

/**
 * Gives a role to an existing account. First administrator: create the account at /inscription, then
 *   npx convex run seed:promote '{"email":"…","role":"ADMIN"}'
 */
export const promote = internalMutation({
  args: { email: v.string(), role: v.union(v.literal("ADMIN"), v.literal("STAFF"), v.literal("CUSTOMER")) },
  handler: async (ctx, { email, role }) => {
    const user = await ctx.runQuery(components.betterAuth.users.getByEmail, { email });
    if (!user) throw new Error("Aucun compte avec cet e-mail : créez-le d'abord sur /inscription.");
    await ctx.runMutation(components.betterAuth.users.setRole, { id: user.id, role });
    return `role ${role} granted`;
  },
});
