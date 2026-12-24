"use client";

import type { Fact } from "@convex/lib/facts";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";

function useFactText() {
  const { t } = useI18n();
  return (f: Fact) => (f.k === "energy" || f.n == null ? (f.v ?? "") : fmt(t.units[f.k], { n: new Intl.NumberFormat("fr-FR", { useGrouping: f.n >= 5000 }).format(f.n).replace(/\s/g, " ") }));
}

/** "A+++" keeps its plus signs on the right in Arabic. */
function FactValue({ fact }: { fact: Fact }) {
  const text = useFactText();
  return <bdi dir={fact.k === "energy" ? "ltr" : undefined}>{text(fact)}</bdi>;
}

/** The deciding figures of a product card, on one line. */
export function FactInline({ facts, className }: { facts: Fact[]; className?: string }) {
  if (!facts.length) return null;
  return (
    <p className={cn("price flex flex-wrap gap-x-2.5 text-sm leading-5 text-muted-foreground", className)}>
      {facts.slice(0, 3).map((f) => <span key={f.k} className="whitespace-nowrap"><FactValue fact={f} /></span>)}
    </p>
  );
}

/** Product page: each figure with what it measures. */
export function FactTable({ facts, label, className }: { facts: Fact[]; label: string; className?: string }) {
  const { t } = useI18n();
  if (!facts.length) return null;
  return (
    <dl aria-label={label} className={cn("flex flex-wrap gap-x-9 gap-y-3", className)}>
      {facts.slice(0, 4).map((f) => (
        <div key={f.k} className="flex flex-col-reverse">
          <dt className="text-sm text-muted-foreground">{t.facts[f.k]}</dt>
          <dd className="price font-heading text-2xl font-extrabold leading-7"><FactValue fact={f} /></dd>
        </div>
      ))}
    </dl>
  );
}
