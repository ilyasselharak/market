"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ProductRail } from "@/components/store/product-card";
import { useRecentlyViewed } from "@/hooks/use-saved-products";
import { useMounted } from "@/hooks/use-mounted";
import { useI18n } from "@/i18n/client";
import type { ProductCard } from "@convex/lib/products";

/** Current catalog data for saved ids, kept in the saved order (removed products drop out). */
function useCards(ids: string[]) {
  return useQuery({
    queryKey: ["cards", ids.join(",")],
    enabled: ids.length > 0,
    staleTime: 60_000,
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/products?ids=${ids.join(",")}`, { signal });
      const items = ((await res.json()) as { items: ProductCard[] }).items;
      const byId = new Map(items.map((p) => [p.id, p]));
      return ids.map((id) => byId.get(id)).filter((p): p is ProductCard => Boolean(p));
    },
  });
}

/** Records a product page view (ids only, in this browser). */
export function TrackRecentlyViewed({ productId }: { productId: string }) {
  const push = useRecentlyViewed((s) => s.push);
  useEffect(() => push(productId), [productId, push]);
  return null;
}

export function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const { t } = useI18n();
  const mounted = useMounted();
  const all = useRecentlyViewed((s) => s.ids);
  const ids = mounted ? all.filter((id) => id !== excludeId).slice(0, 8) : [];
  const { data } = useCards(ids);
  if (!data?.length) return null;
  return (
    <section className="container-page py-8 sm:py-10" aria-labelledby="recent-title">
      <h2 id="recent-title" className="display mb-5 text-[1.7rem] sm:text-[2.2rem]">{t.recent.title}</h2>
      <ProductRail products={data} />
    </section>
  );
}
