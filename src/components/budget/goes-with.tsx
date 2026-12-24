"use client";

import { useMemo, useState } from "react";
import { useMounted } from "@/hooks/use-mounted";
import { useBudgetMemory } from "@/hooks/use-saved-products";
import { Link, useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { goesWith } from "@/lib/budget/goes-with";
import { budgetPath, LANDING_AMOUNTS, roomOfCategory } from "@/lib/budget/rooms";
import { swapLine, type Combination } from "@/lib/budget/solver";
import type { PoolItem } from "@/lib/budget/types";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Receipt } from "./receipt";

/** "Ce qui va avec dans votre budget": the product plus products of its room, within a chosen budget. */
export function GoesWith({ product, pool, defaultAmount, categoryNames }: { product: PoolItem; pool: PoolItem[]; defaultAmount: number; categoryNames: Record<string, string> }) {
  const { t, locale } = useI18n();
  const mounted = useMounted();
  const remembered = useBudgetMemory((s) => s.amount);
  const [chosen, setAmount] = useState<number | null>(null);
  // The shopper's own choice, else their last budget when it leaves room for more than this product.
  const amount = chosen ?? (mounted && remembered && remembered * 100 > product.price * 1.2 ? remembered : defaultAmount);
  const [swaps, setSwaps] = useState<Record<string, Combination<PoolItem>>>({});
  const [marked, setMarked] = useState<string | null>(null);
  const room = roomOfCategory(product.category);

  const amounts = useMemo(() => {
    const list = LANDING_AMOUNTS.filter((a) => a * 100 > product.price * 1.15).slice(0, 4) as number[];
    return list.includes(amount) ? list : [...list, amount].sort((a, b) => a - b);
  }, [amount, product.price]);
  const combos = useMemo(() => goesWith(product, pool, amount * 100, 2), [product, pool, amount]);
  if (!room) return null;
  const price = (c: number) => formatPrice(c, locale);

  return (
    <section aria-labelledby="goes-with-title" className="bg-pale py-10 sm:py-14">
      <div className="container-page">
        <h2 id="goes-with-title" className="display text-[1.9rem] sm:text-[2.5rem]">{t.budget.goesWithTitle}</h2>
        <p className="mt-2 max-w-[60ch] text-muted-foreground">{t.budget.goesWithText}</p>
        <div role="group" aria-label={t.budget.filterLabel} dir="ltr" className="mt-5 flex flex-wrap gap-2">
          {amounts.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={a === amount}
              onClick={() => { setAmount(a); setSwaps({}); }}
              className={cn("price h-11 rounded-md border-2 px-3.5 text-[15px] font-semibold tabular-nums", a === amount ? "border-ink bg-fluo" : "border-ink/15 bg-background hover:border-ink")}
            >
              {price(a * 100)}
            </button>
          ))}
        </div>
        {combos.length === 0 ? (
          <p className="mt-6 text-[15px]">{t.budget.goesWithNone}</p>
        ) : (
          <ul className="mt-6 grid items-start gap-6 md:grid-cols-2">
            {combos.map((original, i) => {
              const combo = swaps[original.key] ?? original;
              return (
                <li key={original.key} className={cn(i > 0 && "max-md:hidden")}>
                  <Receipt
                    combo={combo}
                    index={i + 1}
                    budget={amount * 100}
                    pool={pool}
                    categoryNames={categoryNames}
                    fixedIds={[product.id]}
                    marked={marked}
                    changed={Boolean(swaps[original.key])}
                    onSwap={(lineIndex, next) => {
                      setSwaps((s) => ({ ...s, [original.key]: swapLine(combo, lineIndex, next, amount * 100) }));
                      setMarked(next.id);
                    }}
                    onRestore={() => setSwaps(({ [original.key]: _gone, ...rest }) => rest)}
                  />
                </li>
              );
            })}
          </ul>
        )}
        <Link href={budgetPath(amount, room)} className="mt-6 inline-flex min-h-11 items-center font-semibold text-brand underline decoration-2 underline-offset-4">
          {fmt(t.budget.seeBudgetPage, { amount: price(amount * 100) })}
        </Link>
      </div>
    </section>
  );
}
