"use client";

import { Wallet } from "lucide-react";
import { useBudgetMemory } from "@/hooks/use-saved-products";
import { useMounted } from "@/hooks/use-mounted";
import { Link, useI18n } from "@/i18n/client";
import { budgetPath } from "@/lib/budget/rooms";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Header button: the shopper's last budget (on its yellow ticket), or the budget input when none. */
export function BudgetLink({ className }: { className?: string }) {
  const { t, locale } = useI18n();
  const mounted = useMounted();
  const { amount, room } = useBudgetMemory();
  const known = mounted && amount;
  return (
    <Link href={known ? budgetPath(amount, room ?? "cuisine") : "/"} className={cn("inline-flex h-10 items-center gap-2 rounded-md px-3 text-[15px] font-semibold", known ? "bg-fluo" : "border-2 border-ink/15 hover:border-ink", className)}>
      <Wallet className="size-[18px]" aria-hidden />
      {known ? <span dir="ltr" className="price tabular-nums">{formatPrice(amount * 100, locale)}</span> : t.budget.short}
    </Link>
  );
}
