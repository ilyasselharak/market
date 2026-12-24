"use client";

import { useEffect, useMemo, useState } from "react";
import { useBudgetMemory } from "@/hooks/use-saved-products";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { slotsFor, type PieceSlug, type RoomSlug } from "@/lib/budget/rooms";
import { solveBudget, swapLine, type Combination } from "@/lib/budget/solver";
import type { PoolItem } from "@/lib/budget/types";
import { formatPrice } from "@/lib/money";
import { Receipt } from "./receipt";

const STEP = 3;

/**
 * The combinations for a budget and a room. The solver is deterministic, so the server render (for
 * search engines and a fast first view) and the browser compute exactly the same list.
 */
export function BudgetResults({ pool, amount, room, pieces, categoryNames }: { pool: PoolItem[]; amount: number; room: RoomSlug; pieces: PieceSlug[]; categoryNames: Record<string, string> }) {
  const { t, locale } = useI18n();
  const budget = amount * 100;
  const remember = useBudgetMemory((s) => s.remember);
  const { combinations, unreachable } = useMemo(() => solveBudget(pool, slotsFor(room, pieces), budget), [pool, room, pieces, budget]);
  const [visible, setVisible] = useState(STEP);
  // Swaps chosen by the shopper, by original combination key.
  const [swaps, setSwaps] = useState<Record<string, Combination<PoolItem>>>({});
  const [marked, setMarked] = useState<string | null>(null);

  useEffect(() => remember(amount, room), [amount, room, remember]);

  const price = (c: number) => formatPrice(c, locale);
  const missing = unreachable.map((c) => categoryNames[c] ?? c);

  return (
    <section aria-labelledby="combos-title">
      <h2 id="combos-title" className="display text-[1.9rem] sm:text-4xl">{fmt(t.budget.combosTitle, { amount: price(budget) })}</h2>
      {missing.length ? <p className="mt-2 text-[15px] text-muted-foreground">{fmt(t.budget.missing, { list: missing.join(", ") })}</p> : null}

      <ul className="mt-6 grid items-start gap-x-6 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
        {combinations.slice(0, visible).map((original, i) => {
          const combo = swaps[original.key] ?? original;
          return (
            <li key={original.key}>
              <Receipt
                combo={combo}
                index={i + 1}
                budget={budget}
                pool={pool}
                categoryNames={categoryNames}
                changed={Boolean(swaps[original.key])}
                marked={marked}
                onSwap={(lineIndex, next) => {
                  setSwaps((s) => ({ ...s, [original.key]: swapLine(combo, lineIndex, next, budget) }));
                  setMarked(next.id);
                }}
                onRestore={() => setSwaps(({ [original.key]: _gone, ...rest }) => rest)}
              />
            </li>
          );
        })}
      </ul>

      <div className="mt-8" aria-live="polite">
        {visible < combinations.length ? (
          <button type="button" onClick={() => setVisible((v) => v + STEP)} className="h-12 w-full rounded-md border-2 border-ink px-6 text-[16px] font-semibold hover:bg-ink hover:text-ink-foreground sm:w-auto">
            {t.budget.more}
          </button>
        ) : combinations.length > STEP ? (
          <p className="text-[15px] text-muted-foreground">{t.budget.noMore}</p>
        ) : null}
      </div>
    </section>
  );
}
