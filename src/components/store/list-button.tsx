"use client";

import { Check, ListChecks, ListPlus } from "lucide-react";
import { toast } from "sonner";
import { listCount, useList } from "@/hooks/use-saved-products";
import { useMounted } from "@/hooks/use-mounted";
import { Link, useI18n } from "@/i18n/client";
import { fmt, plural } from "@/i18n/fmt";
import { needOf } from "@/lib/list";
import { cn } from "@/lib/utils";

/** Adds a product to "Ma liste" or takes it out. */
export function ListButton({ product, name, className, full }: { product: { slug: string; name: string; category: string | null }; name: string; className?: string; full?: boolean }) {
  const { t } = useI18n();
  const mounted = useMounted();
  const on = useList((s) => s.extras.includes(product.slug) || Object.values(s.locked).includes(product.slug)) && mounted;
  const toggle = useList((s) => s.toggle);
  const Icon = on ? Check : ListPlus;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={fmt(on ? t.list.removeNamed : t.list.addNamed, { name })}
      onClick={() => toast(toggle({ slug: product.slug, need: needOf(product) }) === "added" ? t.list.added : t.list.removed)}
      className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-full border-2 px-3 text-[15px] font-semibold transition-colors", on ? "border-ink bg-fluo" : "border-input bg-white hover:border-ink", className)}
    >
      <Icon className="size-4.5 shrink-0" strokeWidth={on ? 3 : 2} aria-hidden /> <span className="truncate">{full ? (on ? t.list.inList : t.list.add) : t.list.short}</span>
    </button>
  );
}

/** Header entry: the list and how many products it holds. */
export function ListLink({ className }: { className?: string }) {
  const { t, locale } = useI18n();
  const mounted = useMounted();
  const n = useList(listCount);
  return (
    <Link href="/liste" className={cn("inline-flex h-11 items-center gap-2 rounded-full bg-fluo px-4 text-[15px] font-semibold hover:bg-[color-mix(in_oklab,var(--fluo),var(--ink)_8%)]", className)} aria-label={mounted ? plural(locale, n, t.list.headerLabel) : t.list.title}>
      <ListChecks className="size-5" aria-hidden /> {t.list.title}
    </Link>
  );
}
