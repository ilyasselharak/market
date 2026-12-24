"use client";

import { StoreImage } from "@/components/shared/store-image";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { FactInline } from "@/components/store/facts";
import { FitLine } from "@/components/store/fit";
import { ListButton } from "@/components/store/list-button";
import { Price } from "@/components/store/price";
import { Link, useI18n } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { discountPercent } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { ProductCard as ProductCardData } from "@convex/lib/products";

/** Products at or under this stock show "Only N left" (real stock, never invented urgency). */
const LOW_STOCK = 3;

/** Photo, name, who it suits, the figures, the price, then "my list" beside "add to cart". */
export function ProductCard({ product, priority }: { product: ProductCardData; priority?: boolean }) {
  const { t, locale } = useI18n();
  const name = localName(locale, product);
  const first = product.images[0];
  const off = discountPercent(product.price, product.compareAtPrice);
  const soldOut = product.stock <= 0;

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-square overflow-hidden rounded-md bg-pale sm:aspect-[8/7]">
        <StoreImage
          cutout
          imageKey={first?.key}
          alt={(locale === "ar" && first?.altAr) || first?.alt || name}
          fill
          sizes="(min-width: 1280px) 300px, (min-width: 640px) 33vw, 50vw"
          className={cn("object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03] sm:p-7", soldOut && "opacity-45")}
          priority={priority}
        />
        {off ? <span dir="ltr" className="price absolute start-2.5 top-2.5 rounded-full bg-ink px-2.5 py-1.5 text-sm font-bold leading-none text-ink-foreground">-{off}%</span> : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col pt-3">
        <h3 className="line-clamp-3 font-sans text-[15px] font-semibold leading-5 tracking-normal sm:line-clamp-2 sm:min-h-10">
          <Link href={`/produit/${product.slug}`} prefetch={false} className="after:absolute after:inset-0 after:rounded-md group-hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring">{name}</Link>
        </h3>
        <FitLine fit={product.fit} className="mt-2" />
        <FactInline facts={product.facts} className="mt-1" />
        <div className="mt-auto pt-2.5">
          <Price price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
          {soldOut ? <p className="text-[13px] text-muted-foreground">{t.common.outOfStock}</p> : product.stock <= LOW_STOCK ? <p className="text-[13px] font-medium text-destructive">{fmt(t.product.lowStock, { count: product.stock })}</p> : null}
          <div className="relative z-10 mt-2.5 flex gap-2">
            <ListButton product={product} name={name} className="min-w-0 flex-1" />
            {soldOut ? null : (
              <AddToCartButton
                variant="icon"
                className="shrink-0 bg-primary text-primary-foreground hover:bg-brand-strong"
                product={{ productId: product.id, slug: product.slug, name, price: product.price, imageKey: first?.key ?? null, maxQuantity: product.stock }}
              />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, priorityCount = 0, beside }: { products: ProductCardData[]; priorityCount?: number; beside?: boolean }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3", beside ? "2xl:grid-cols-4" : "lg:grid-cols-4")}>
      {products.map((p, i) => <li key={p.id}><ProductCard product={p} priority={i < priorityCount} /></li>)}
    </ul>
  );
}

/** Horizontal scroller on phones and tablets; one full row on desktop. */
export function ProductRail({ products }: { products: ProductCardData[] }) {
  return (
    <ul className="-mx-4 flex snap-x scroll-px-4 gap-3.5 overflow-x-auto px-4 pb-2 scrollbar-none sm:-mx-6 sm:scroll-px-6 sm:gap-5 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
      {products.slice(0, 8).map((p, i) => (
        <li key={p.id} className={cn("w-[62%] shrink-0 snap-start sm:w-[34%] lg:w-auto", i >= 4 && "lg:hidden")}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
