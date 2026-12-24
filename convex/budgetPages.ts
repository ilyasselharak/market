import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { fail } from "./lib/errors";
import { opt } from "./lib/products";

// Texts of the budget landing pages /budget/<amount>/<room>. Empty fields = generated text.

const out = (d: { _id: string; amount: number; room: string; title?: string; titleAr?: string; metaDescription?: string; metaDescriptionAr?: string; h1?: string; h1Ar?: string; intro?: string; introAr?: string; updatedAt: number }) => ({
  id: d._id as string,
  amount: d.amount,
  room: d.room,
  title: d.title ?? null,
  titleAr: d.titleAr ?? null,
  metaDescription: d.metaDescription ?? null,
  metaDescriptionAr: d.metaDescriptionAr ?? null,
  h1: d.h1 ?? null,
  h1Ar: d.h1Ar ?? null,
  intro: d.intro ?? null,
  introAr: d.introAr ?? null,
  updatedAt: d.updatedAt,
});

export const get = query({
  args: { amount: v.number(), room: v.string() },
  handler: async (ctx, { amount, room }) => {
    const d = await ctx.db.query("budgetPages").withIndex("by_amount_room", (q) => q.eq("amount", amount).eq("room", room)).first();
    return d ? out(d) : null;
  },
});

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return (await ctx.db.query("budgetPages").collect()).map(out);
  },
});

const LIMITS = { title: 80, metaDescription: 180, h1: 120, intro: 1200 } as const;

export const upsert = mutation({
  args: {
    amount: v.number(),
    room: v.string(),
    title: v.optional(v.string()),
    titleAr: v.optional(v.string()),
    metaDescription: v.optional(v.string()),
    metaDescriptionAr: v.optional(v.string()),
    h1: v.optional(v.string()),
    h1Ar: v.optional(v.string()),
    intro: v.optional(v.string()),
    introAr: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    await requireAdmin(ctx);
    if (!Number.isInteger(a.amount) || a.amount < 500 || a.amount > 200000) fail("Montant invalide.");
    if (!/^[a-z-]{2,40}$/.test(a.room)) fail("Pièce invalide.");
    for (const [k, max] of Object.entries(LIMITS)) {
      for (const key of [k, `${k}Ar`] as const) {
        const val = (a as Record<string, unknown>)[key];
        if (typeof val === "string" && val.length > max) fail(`Texte trop long (${key}, ${max} caractères au plus).`);
      }
    }
    const fields = {
      title: opt(a.title?.trim()), titleAr: opt(a.titleAr?.trim()),
      metaDescription: opt(a.metaDescription?.trim()), metaDescriptionAr: opt(a.metaDescriptionAr?.trim()),
      h1: opt(a.h1?.trim()), h1Ar: opt(a.h1Ar?.trim()),
      intro: opt(a.intro?.trim()), introAr: opt(a.introAr?.trim()),
      updatedAt: Date.now(),
    };
    const existing = await ctx.db.query("budgetPages").withIndex("by_amount_room", (q) => q.eq("amount", a.amount).eq("room", a.room)).first();
    if (existing) await ctx.db.patch(existing._id, fields);
    else await ctx.db.insert("budgetPages", { amount: a.amount, room: a.room, ...fields });
  },
});

export const remove = mutation({
  args: { amount: v.number(), room: v.string() },
  handler: async (ctx, { amount, room }) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("budgetPages").withIndex("by_amount_room", (q) => q.eq("amount", amount).eq("room", room)).first();
    if (existing) await ctx.db.delete(existing._id);
  },
});
