"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeftRight, RotateCcw, ShoppingCart } from "lucide-react";
import { StoreImage } from "@/components/shared/store-image";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/hooks/use-cart";
import { Link, useI18n } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { alternativesFor, type Combination } from "@/lib/budget/solver";
import type { PoolItem } from "@/lib/budget/types";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

export type ReceiptProps = {
  combo: Combination<PoolItem>;
  /** Shown as "Combinaison n". */
  index: number;
  /** Centimes. */
  budget: number;
  pool: PoolItem[];
  categoryNames: Record<string, string>;
  /** Swapping is offered when given. */
  onSwap?: (lineIndex: number, next: PoolItem) => void;
  onRestore?: () => void;
  changed?: boolean;
  /** Line ids that just changed (flash once). */
  marked?: string | null;
  /** Lines that cannot be swapped (the product of the page). */
  fixedIds?: string[];
  headingLevel?: "h2" | "h3";
  className?: string;
};

/** One combination printed like a till receipt: lines, budget, total, money left, one button for all. */
export function Receipt({ combo, index, budget, pool, categoryNames, onSwap, onRestore, changed, marked, fixedIds = [], headingLevel = "h3", className }: ReceiptProps) {
  const { t, locale } = useI18n();
  const addAll = useCart((s) => s.addAll);
  const [swapAt, setSwapAt] = useState<number | null>(null);
  const price = (c: number) => formatPrice(c, locale);
  const H = headingLevel;
  const swapLine = swapAt === null ? null : combo.lines[swapAt];
  const alternatives = swapAt === null ? [] : alternativesFor(combo, swapAt, pool, budget);

  const addToCart = () => {
    addAll(
      combo.lines.map(({ item }) => ({
        productId: item.id,
        slug: item.slug,
        name: localName(locale, item),
        price: item.price,
        imageKey: item.image?.key ?? null,
        maxQuantity: item.maxQuantity,
      })),
    );
    toast.success(t.budget.added);
  };

  return (
    <article className={cn("receipt-wrap", className)}>
      <div className="receipt px-4 pt-4 sm:px-5">
        <header className="flex items-baseline justify-between gap-3 pb-3">
          <H className="display text-[1.35rem]">{fmt(t.budget.combo, { n: index })}</H>
          <span className="text-sm text-muted-foreground">{plural(locale, combo.lines.length, t.budget.items)}</span>
        </header>
        <div className="rule-dashed" />
        <ul className="divide-y divide-dashed divide-input/70">
          {combo.lines.map((line, i) => {
            const name = localName(locale, line.item);
            const fixed = fixedIds.includes(line.item.id);
            return (
              <li key={line.item.id} className={cn("flex gap-3 py-3", marked === line.item.id && "line-marked")}>
                <div className="relative size-14 shrink-0 overflow-hidden rounded bg-pale">
                  <StoreImage imageKey={line.item.image?.key} alt={line.item.image?.alt || name} fill sizes="56px" className="object-contain p-1" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex gap-2 text-xs text-muted-foreground">
                    <span>{categoryNames[line.item.category] ?? line.item.category}</span>
                    {line.item.brand ? <span dir="auto" className="font-semibold text-foreground/70">{line.item.brand}</span> : null}
                  </p>
                  <div className="flex items-end gap-1.5">
                    <Link href={`/produit/${line.item.slug}`} prefetch={false} className="line-clamp-2 text-[15px] font-medium leading-5 hover:underline">
                      {name}
                    </Link>
                    <span className="leader max-sm:hidden" aria-hidden />
                    <span className="price shrink-0 whitespace-nowrap text-[15px] font-semibold tabular-nums max-sm:hidden">{price(line.item.price)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    {onSwap && !fixed ? (
                      <button type="button" onClick={() => setSwapAt(i)} className="-ms-1 inline-flex min-h-9 items-center gap-1.5 rounded px-1 text-sm font-medium text-brand hover:underline">
                        <ArrowLeftRight className="size-4" aria-hidden />
                        {t.budget.swap}
                        <span className="sr-only">: {name}</span>
                      </button>
                    ) : <span />}
                    <span className="price whitespace-nowrap text-[15px] font-semibold tabular-nums sm:hidden">{price(line.item.price)}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="rule-dashed" />
        <dl className="space-y-1 py-3 text-[15px]">
          <div className="flex justify-between text-muted-foreground"><dt>{t.budget.budgetLine}</dt><dd className="price tabular-nums">{price(budget)}</dd></div>
          <div className="flex justify-between font-semibold"><dt>{t.budget.total}</dt><dd className="price tabular-nums">{price(combo.total)}</dd></div>
          <div className="flex items-baseline justify-between pt-1 text-success">
            <dt className="font-medium">{t.budget.left}</dt>
            <dd className="ticket-figure text-[1.7rem]">{price(combo.left)}</dd>
          </div>
        </dl>
        <button type="button" onClick={addToCart} className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand text-[16px] font-semibold text-primary-foreground hover:bg-brand-strong">
          <ShoppingCart className="size-5" aria-hidden />
          {t.budget.addAll}
        </button>
        {changed && onRestore ? (
          <button type="button" onClick={onRestore} className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline">
            <RotateCcw className="size-4" aria-hidden /> {t.budget.swapRestore}
          </button>
        ) : null}
      </div>

      <Sheet open={swapAt !== null} onOpenChange={(o) => !o && setSwapAt(null)}>
        <SheetContent side="bottom" className="mx-auto max-h-[85dvh] w-full max-w-xl gap-0 rounded-t-2xl p-0">
          <SheetHeader className="border-b px-5 py-4 text-start">
            <SheetTitle className="text-lg">{swapLine ? fmt(t.budget.swapTitle, { name: localName(locale, swapLine.item) }) : ""}</SheetTitle>
            <SheetDescription>{fmt(t.budget.swapHint, { amount: price(budget) })}</SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto px-3 py-2">
            {alternatives.length === 0 ? (
              <p className="px-2 py-6 text-[15px] text-muted-foreground">{t.budget.swapNone}</p>
            ) : (
              <ul>
                {alternatives.map((alt) => {
                  const diff = alt.price - (swapLine?.item.price ?? 0);
                  const name = localName(locale, alt);
                  return (
                    <li key={alt.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSwap?.(swapAt!, alt);
                          setSwapAt(null);
                        }}
                        className="flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-start hover:bg-muted"
                      >
                        <span className="relative size-12 shrink-0 overflow-hidden rounded bg-pale">
                          <StoreImage imageKey={alt.image?.key} alt="" fill sizes="48px" className="object-contain p-1" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-[15px] leading-5">{name}</span>
                          <span className="text-xs text-muted-foreground" dir="auto">{alt.brand}</span>
                        </span>
                        <span className="text-end">
                          <span className="price block whitespace-nowrap font-semibold tabular-nums">{price(alt.price)}</span>
                          <span dir="ltr" className={cn("price block whitespace-nowrap text-xs tabular-nums", diff > 0 ? "text-muted-foreground" : "text-success")}>
                            {diff > 0 ? "+" : "−"}{price(Math.abs(diff))}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </article>
  );
}
