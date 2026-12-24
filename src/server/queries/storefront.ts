import "server-only";
import { unstable_cache } from "next/cache";
import type { FunctionReturnType } from "convex/server";
import { api } from "@convex/_generated/api";
import { buildSafe, isBuilding } from "@/lib/build-safe";
import { publicQuery } from "@/lib/convex";
import { needOf, type ListItem } from "@/lib/list";
import { logger } from "@/lib/logger";
import { TAGS } from "@/server/cache";
import { listProductsCached, navCategoriesCached, type ProductCardData } from "@/server/queries/catalog";

const CACHE = { tags: [TAGS.catalog], revalidate: 600 };
const V = "v1";

export type Storefront = NonNullable<FunctionReturnType<typeof api.catalog.storefront>>;
const EMPTY: Storefront = { banners: [], collections: [], sections: [], theme: null };

/**
 * Homepage merchandising (Admin → Vitrine). Falls back to an empty configuration when the
 * Convex functions are not deployed yet, so the storefront never breaks on a code/backend mismatch.
 */
export const getStorefront = buildSafe(
  "getStorefront",
  unstable_cache(
    async (): Promise<Storefront> => {
      try {
        return (await publicQuery(api.catalog.storefront, {})) ?? EMPTY;
      } catch (err) {
        // At build time, render the page on request rather than caching an empty storefront.
        if (isBuilding()) throw err;
        logger.warn("storefront query unavailable, using defaults", { err: String(err) });
        return EMPTY;
      }
    },
    ["storefront", V],
    CACHE,
  ),
);

/** Fresh cards for saved product ids (recently viewed). Never cached: prices and stock must be current. */
export async function getProductCards(ids: string[]): Promise<ProductCardData[]> {
  if (!ids.length) return [];
  try {
    return await publicQuery(api.catalog.productCards, { ids });
  } catch {
    // Older backend: same live price and stock, without brand or original price (never guessed).
    const rows = await publicQuery(api.catalog.productsForCart, { ids });
    return rows.map((p) => ({
      id: p.id,
      name: p.name,
      nameAr: null,
      slug: p.slug,
      price: p.price,
      compareAtPrice: null,
      stock: p.stock,
      isFeatured: false,
      createdAt: 0,
      brand: null,
      category: null,
      facts: [],
      fit: null,
      images: p.images.map((i) => ({ key: i.key, alt: null, altAr: null, width: null, height: null })),
    }));
  }
}

/**
 * Photo for each top-level category: its own image when set in Admin, else the photo of its
 * best-selling in-stock product (a real product of that category, never a stock picture).
 */
export const getCategoryCovers = buildSafe(
  "getCategoryCovers",
  unstable_cache(
    async (): Promise<Record<string, { key: string; alt: string | null } | null>> => {
      const cats = await navCategoriesCached();
      const entries = await Promise.all(
        cats.map(async (c) => {
          if (c.imageKey) return [c.id, { key: c.imageKey, alt: c.imageAlt }] as const;
          const r = await listProductsCached({ categoryId: c.id, includeChildCategories: c.children.map((ch) => ch.id), inStock: true, sort: "meilleures-ventes" });
          const img = r.items.find((p) => p.images.length)?.images[0];
          return [c.id, img ? { key: img.key, alt: null } : null] as const;
        }),
      );
      return Object.fromEntries(entries);
    },
    ["category-covers", V],
    CACHE,
  ),
);

const loadCards = buildSafe(
  "listItems",
  unstable_cache(
    async () => {
      try {
        return await publicQuery(api.catalog.listItems, {});
      } catch (err) {
        if (isBuilding()) throw err;
        logger.warn("list query unavailable", { err: String(err) });
        return [];
      }
    },
    ["list-items", V],
    CACHE,
  ),
);

/** Products on sale now, reduced to what the list builder needs in the browser. */
export async function getListItems(): Promise<ListItem[]> {
  return (await loadCards()).map((p) => ({ id: p.id, slug: p.slug, name: p.name, nameAr: p.nameAr, price: p.price, stock: p.stock, image: p.images[0]?.key ?? null, need: needOf(p), fit: p.fit }));
}

/** Same products as full cards. */
export const getStockCards = loadCards;

/** Brands ranked by number of active products (from the catalog facets), with their logos. */
export const getBrandRanking = buildSafe(
  "getBrandRanking",
  unstable_cache(
    async () => {
      const r = await listProductsCached({});
      return r.facets.brands.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "fr"));
    },
    ["brand-ranking", V],
    CACHE,
  ),
);
