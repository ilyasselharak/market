import type { FunctionReturnType } from "convex/server";
import type { api } from "@convex/_generated/api";

/** A product as the budget search sees it (convex/catalog.ts:budgetPool). */
export type PoolItem = FunctionReturnType<typeof api.catalog.budgetPool>[number];

/** Only the products of the given categories: what a page needs to send to the browser. */
export const poolFor = (pool: PoolItem[], categories: string[]) => pool.filter((p) => categories.includes(p.category));
