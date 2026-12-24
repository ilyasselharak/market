import "server-only";
import { unstable_cache } from "next/cache";
import { api } from "@convex/_generated/api";
import { buildSafe, isBuilding } from "@/lib/build-safe";
import { publicQuery } from "@/lib/convex";
import { localName, type Locale } from "@/i18n/config";
import { TAGS } from "@/server/cache";
import { getNavCategories } from "@/server/queries/catalog";

/** Texts written in Admin → Pages budget for one amount and room (null = generated text). */
export const getBudgetPageText = buildSafe(
  "getBudgetPageText",
  unstable_cache(
    async (amount: number, room: string) => {
      try {
        return await publicQuery(api.budgetPages.get, { amount, room });
      } catch (err) {
        if (isBuilding()) throw err;
        return null;
      }
    },
    ["budget-page", "v1"],
    { tags: [TAGS.budget], revalidate: 3600 },
  ),
);

/** Category slug → name in the page language, for every category (children included). */
export async function getCategoryNames(locale: Locale): Promise<Record<string, string>> {
  const roots = await getNavCategories();
  const out: Record<string, string> = {};
  for (const c of roots) {
    out[c.slug] = localName(locale, c);
    for (const ch of c.children) out[ch.slug] = localName(locale, ch);
  }
  return out;
}

export { budgetCopy } from "@/lib/budget/copy";
