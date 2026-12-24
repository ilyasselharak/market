import { StoreImage } from "@/components/shared/store-image";
import { localName, localizePath, type Locale } from "@/i18n/config";
import type { PoolItem } from "@/lib/budget/types";
import { formatPrice } from "@/lib/money";
import Link from "next/link";

/** A product with its price on a white tag: used for "the best products that fit". Server component. */
export function BudgetTile({ item, locale, categoryName, left }: { item: PoolItem; locale: Locale; categoryName?: string; left?: string }) {
  const name = localName(locale, item);
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-square overflow-hidden rounded-md bg-pale">
        <StoreImage imageKey={item.image?.key} alt={item.image?.alt || name} fill sizes="(min-width: 1024px) 240px, 45vw" className="object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03]" />
      </div>
      <p className="mt-2.5 text-xs text-muted-foreground">{categoryName}</p>
      <h3 className="mt-0.5 line-clamp-2 text-[15px] font-medium leading-5">
        <Link href={localizePath(locale, `/produit/${item.slug}`)} prefetch={false} className="after:absolute after:inset-0 group-hover:underline">{name}</Link>
      </h3>
      <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-2 pt-2">
        <span className="price text-lg font-bold tabular-nums">{formatPrice(item.price, locale)}</span>
        {left ? <span className="text-sm text-success">{left}</span> : null}
      </div>
    </article>
  );
}
