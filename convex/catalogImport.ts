import { v } from "convex/values";
import catalog from "../src/data/catalog.json";
import { CATEGORIES } from "../src/data/categories";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction, internalMutation } from "./_generated/server";
import { buildSearchText } from "./lib/products";

/**
 * First catalogue: departments, brands and products shipped in src/data, with photos in
 * public/images/catalog. Adds what is missing and never overwrites what was edited in Admin, so it
 * can be run again at any time:  npx convex run catalogImport:run
 */

type Seed = {
  sku: string; sourceId?: string; slug: string; name: string; nameAr?: string; brand?: string; category: string;
  price: number; compareAtPrice?: number; stock: number; isFeatured?: boolean; warrantyMonths?: number;
  short?: string; shortAr?: string; description?: string; descriptionAr?: string;
  specs?: { label: string; value: string }[];
  faq?: { question: string; answer: string; questionAr?: string; answerAr?: string }[];
  images: { file: string; alt?: string | null; altAr?: string | null }[];
};
const PRODUCTS = catalog.products as Seed[];
const BATCH = 25;
const photo = (file: string) => `/images/catalog/${file}.webp`;

export const taxonomy = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const ids = new Map<string, Id<"categories">>();
    let added = 0;
    // Parents come before their children in the list.
    for (const [position, c] of CATEGORIES.entries()) {
      const existing = await ctx.db.query("categories").withIndex("by_slug", (q) => q.eq("slug", c.slug)).first();
      if (existing) {
        ids.set(c.slug, existing._id);
        continue;
      }
      const cover = PRODUCTS.find((p) => p.sku === c.cover);
      ids.set(
        c.slug,
        await ctx.db.insert("categories", {
          name: c.fr, nameAr: c.ar, slug: c.slug, icon: c.icon, description: c.introFr, position, isActive: true,
          parentId: c.parent ? ids.get(c.parent) : undefined,
          imageKey: cover ? photo(cover.images[0].file) : undefined,
          seo: { longDescription: c.guideFr, descriptionAr: c.guideAr, metaDescriptionAr: c.introAr },
          updatedAt: now,
        }),
      );
      added++;
    }
    for (const b of catalog.brands) {
      if (await ctx.db.query("brands").withIndex("by_slug", (q) => q.eq("slug", b.slug)).first()) continue;
      await ctx.db.insert("brands", { name: b.name, slug: b.slug, isActive: true, updatedAt: now });
      added++;
    }
    return added;
  },
});

export const products = internalMutation({
  args: { offset: v.number() },
  handler: async (ctx, { offset }) => {
    const now = Date.now();
    let added = 0;
    for (const p of PRODUCTS.slice(offset, offset + BATCH)) {
      if (await ctx.db.query("products").withIndex("by_sku", (q) => q.eq("sku", p.sku)).first()) continue;
      const category = await ctx.db.query("categories").withIndex("by_slug", (q) => q.eq("slug", p.category)).first();
      const brand = p.brand ? await ctx.db.query("brands").withIndex("by_slug", (q) => q.eq("slug", p.brand!)).first() : null;
      const fields = {
        name: p.name, nameAr: p.nameAr, slug: p.slug, sku: p.sku,
        shortDescription: p.short, description: p.description,
        price: p.price, compareAtPrice: p.compareAtPrice, stock: p.stock, lowStockThreshold: 3,
        status: "ACTIVE" as const, isFeatured: p.isFeatured ?? false, warrantyMonths: p.warrantyMonths,
        specs: p.specs ?? [], faq: p.faq?.length ? p.faq : undefined,
        categoryId: category?._id, brandId: brand?._id,
        images: p.images.map((i) => ({ key: photo(i.file), alt: i.alt ?? undefined, altAr: i.altAr ?? undefined })),
        seo: { descriptionAr: p.descriptionAr, shortDescriptionAr: p.shortAr },
        salesCount: 0,
        sourceId: p.sourceId,
        updatedAt: now,
      };
      const productId = await ctx.db.insert("products", { ...fields, searchText: await buildSearchText(ctx, fields) });
      if (p.stock) await ctx.db.insert("inventoryMovements", { productId, delta: p.stock, stockAfter: p.stock, reason: "RESTOCK", note: "Stock initial (import)" });
      added++;
    }
    return added;
  },
});

export const run = internalAction({
  args: {},
  handler: async (ctx): Promise<{ categoriesAndBrands: number; products: number; total: number }> => {
    const categoriesAndBrands: number = await ctx.runMutation(internal.catalogImport.taxonomy, {});
    let added = 0;
    for (let offset = 0; offset < PRODUCTS.length; offset += BATCH) added += await ctx.runMutation(internal.catalogImport.products, { offset });
    return { categoriesAndBrands, products: added, total: PRODUCTS.length };
  },
});
