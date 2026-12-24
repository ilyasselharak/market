"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { ListSheet } from "@/components/store/list-sheet";
import { usePrice } from "@/components/store/price";
import { useList } from "@/hooks/use-saved-products";
import { useMounted } from "@/hooks/use-mounted";
import { useI18n, useLocalePath } from "@/i18n/client";
import { buildList, BUDGET, clampBudget, DEFAULT_LIST, HOUSEHOLDS, NEEDS, type ListItem, type ListState, type Need } from "@/lib/list";
import { cn } from "@/lib/utils";

/** How many people and how much: the only two questions. */
function Controls({ people, budget, onChange }: { people: number; budget: number; onChange: (p: { people?: number; budget?: number }) => void }) {
  const { t } = useI18n();
  const price = usePrice();
  const ratio = (budget - BUDGET.min) / (BUDGET.max - BUDGET.min);
  return (
    <div className="space-y-6 sm:space-y-8">
      <fieldset>
        <legend className="mb-2.5 text-[17px] font-bold">{t.list.peopleLabel}</legend>
        <div className="grid grid-cols-4 gap-2">
          {HOUSEHOLDS.map((n, i) => (
            <button key={n} type="button" aria-pressed={people === n} aria-label={t.list.peopleNames[i]} onClick={() => onChange({ people: n })} className={cn("price h-13 rounded-full border-2 text-lg font-bold transition-colors", people === n ? "border-ink bg-ink text-ink-foreground" : "border-ink/25 bg-white hover:border-ink")}>{t.list.peopleShort[i]}</button>
          ))}
        </div>
      </fieldset>
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="list-budget" className="text-[17px] font-bold">{t.list.budgetLabel}</label>
          <output htmlFor="list-budget" className="price display text-[1.75rem] sm:text-[2.1rem]">{price(budget * 100)}</output>
        </div>
        <input
          id="list-budget"
          type="range"
          min={BUDGET.min}
          max={BUDGET.max}
          step={BUDGET.step}
          value={budget}
          aria-valuetext={price(budget * 100)}
          onChange={(e) => onChange({ budget: clampBudget(Number(e.target.value)) })}
          className="budget-range mt-2 w-full"
          style={{ "--at": `${ratio * 100}%` } as React.CSSProperties}
        />
      </div>
    </div>
  );
}

/** The visitor's own list: questions on one side, the sheet on the other. Saved in the browser. */
export function ListBuilder({ items, children }: { items: ListItem[]; children: React.ReactNode }) {
  const { t } = useI18n();
  const mounted = useMounted();
  const store = useList();
  const { people, budget, needs } = mounted ? store : DEFAULT_LIST;
  const locked = mounted ? store.locked : undefined;
  const extraSlugs = mounted ? store.extras.join(",") : "";

  const { plan, extras } = useMemo(() => {
    const extras = extraSlugs.split(",").map((s) => items.find((i) => i.slug === s)).filter((i): i is ListItem => Boolean(i));
    return { extras, plan: buildList({ items, needs, people, budget, locked, spent: extras.reduce((s, i) => s + i.price, 0) }) };
  }, [items, needs, people, budget, locked, extraSlugs]);

  const waiting = plan.waiting.join(",");
  useEffect(() => {
    if (mounted) useList.setState({ waiting: waiting ? (waiting.split(",") as Need[]) : [] });
  }, [mounted, waiting]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:gap-16">
      <div className="lg:pt-8">
        {children}
        <div className="mt-7 max-w-xl sm:mt-10"><Controls people={people} budget={budget} onChange={store.set} /></div>
      </div>
      <ListSheet
        title={t.list.sheetTitle}
        lines={[...plan.lines, ...extras.map((item) => ({ need: null, item }))]}
        waiting={plan.waiting}
        budget={budget}
        people={people}
        edit={{
          items,
          absent: NEEDS.filter((n) => !needs.includes(n) && items.some((i) => i.need === n)),
          onChoose: store.choose,
          onAdd: store.toggleNeed,
          onRemove: ({ need, item }) => (need ? store.toggleNeed(need) : store.drop(item.slug)),
        }}
      />
    </div>
  );
}

/** A ready-made or received list: shown as it is, until the visitor makes it theirs. */
export function FixedList({ title, lines, people, budget, state }: { title: string; lines: { need: Need | null; item: ListItem }[]; people: number; budget: number | null; state: ListState & { locked?: Partial<Record<Need, string>>; extras?: string[] } }) {
  const { t } = useI18n();
  const load = useList((s) => s.load);
  const router = useRouter();
  const lp = useLocalePath();
  return (
    <ListSheet title={title} lines={lines} people={people} budget={budget}>
      <button type="button" onClick={() => { load(state); router.push(lp("/liste")); }} className="mt-3 h-12 w-full rounded-full border-2 border-input font-semibold hover:border-ink hover:bg-pale">{t.list.adapt}</button>
    </ListSheet>
  );
}
