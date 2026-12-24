"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Loader2, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Link, useI18n } from "@/i18n/client";
import { fmt, plural } from "@/i18n/fmt";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { ListingResult } from "@/server/queries/catalog";

type Facets = ListingResult["facets"];
type UrlState = ReturnType<typeof useUrlState>;

const SORTS = ["pertinence", "meilleures-ventes", "nouveautes", "prix-asc", "prix-desc"] as const;
const FILTER_KEYS = ["marque", "min", "max", "stock", "promo"] as const;
const CLEAR = Object.fromEntries(FILTER_KEYS.map((k) => [k, null]));
const BUDGETS = [300, 500, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000];

function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v == null || v === "") next.delete(k);
      else next.set(k, v);
    }
    // Any filter/sort change goes back to page 1.
    if (!("page" in changes)) next.delete("page");
    startTransition(() => router.push(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }
  return { sp, update, pending };
}

/** Shared by the desktop popover and the phone sheet. */
function PriceFilter({ facets, state, onDone }: { facets: Facets; state: UrlState; onDone?: () => void }) {
  const { t, locale } = useI18n();
  const { sp, update } = state;
  const [min, setMin] = useState(sp.get("min") ?? "");
  const [max, setMax] = useState(sp.get("max") ?? "");
  // Four budgets spread over what this page really sells.
  const useful = BUDGETS.filter((b) => b * 100 >= facets.minPrice && b * 100 < facets.maxPrice);
  const step = Math.max(1, Math.ceil(useful.length / 4));
  const budgets = useful.filter((_, i) => i % step === 0).slice(0, 4);
  const chip = (on: boolean) => cn("h-11 whitespace-nowrap rounded-full px-1 text-[13px] font-medium", on ? "bg-ink text-ink-foreground" : "bg-pale hover:bg-secondary");
  return (
    <div className="space-y-4">
      {budgets.length ? (
        <div className="grid grid-cols-2 gap-2">
          {budgets.map((b) => {
            const on = sp.get("max") === String(b) && !sp.get("min");
            return (
              <button key={b} type="button" aria-pressed={on} className={chip(on)} onClick={() => { setMin(""); setMax(on ? "" : String(b)); update({ min: null, max: on ? null : String(b) }); onDone?.(); }}>
                {fmt(t.listing.upTo, { amount: formatPrice(b * 100, locale) })}
              </button>
            );
          })}
        </div>
      ) : null}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update({ min: min || null, max: max || null });
          onDone?.();
        }}
      >
        <p className="mb-2 text-sm text-muted-foreground">{t.listing.ownRange}</p>
        <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <Input inputMode="numeric" dir="ltr" placeholder={String(Math.floor(facets.minPrice / 100))} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} aria-label={`${t.listing.price}, ${t.listing.min}`} className="h-11 min-w-0" />
          <Input inputMode="numeric" dir="ltr" placeholder={String(Math.ceil(facets.maxPrice / 100))} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} aria-label={`${t.listing.price}, ${t.listing.max}`} className="h-11 min-w-0" />
          <Button type="submit" variant="outline" className="h-11">{t.listing.apply}</Button>
        </div>
      </form>
    </div>
  );
}

function BrandFilter({ facets, state, className }: { facets: Facets; state: UrlState; className?: string }) {
  const selected = (state.sp.get("marque") ?? "").split(",").filter(Boolean);
  const toggle = (slug: string, on: boolean) => state.update({ marque: (on ? [...selected, slug] : selected.filter((s) => s !== slug)).join(",") || null });
  return (
    <ul className={className}>
      {facets.brands.map((b) => (
        <li key={b.id}>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-[15px] hover:bg-pale">
            <Checkbox checked={selected.includes(b.slug)} onCheckedChange={(v) => toggle(b.slug, v === true)} />
            <span className="flex-1">{b.name}</span>
            <span className="price text-sm text-muted-foreground">{b.count}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[15px] font-medium transition-colors", on ? "bg-ink text-ink-foreground" : "bg-pale hover:bg-secondary")}>
      {children}
    </button>
  );
}

/** Desktop: every filter open beside the products, nothing to unfold. */
export function FilterColumn({ facets, hideBrands, hideSale }: { facets: Facets; hideBrands?: boolean; hideSale?: boolean }) {
  const { t } = useI18n();
  const state = useUrlState();
  const { sp, update } = state;
  const check = (key: "stock" | "promo", label: string) => (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-[15px] hover:bg-pale">
      <Checkbox checked={sp.get(key) === "1"} onCheckedChange={(v) => update({ [key]: v === true ? "1" : null })} /> {label}
    </label>
  );
  return (
    <aside className="hidden lg:block" aria-label={t.listing.filters}>
      <div className="sticky top-24 max-h-[calc(100dvh-7rem)] space-y-6 overflow-y-auto pb-4 pe-2 xl:top-36 xl:max-h-[calc(100dvh-10rem)]">
        {facets.maxPrice > 0 ? <section><h2 className="mb-3 text-lg font-semibold">{t.listing.budget}</h2><PriceFilter key={`${sp.get("min")}-${sp.get("max")}`} facets={facets} state={state} /></section> : null}
        <section><h2 className="mb-1.5 text-lg font-semibold">{t.listing.availability}</h2><div className="-mx-2">{check("stock", t.listing.inStockOnly)}{hideSale ? null : check("promo", t.listing.onSale)}</div></section>
        {!hideBrands && facets.brands.length > 1 ? <section><h2 className="mb-1.5 text-lg font-semibold">{t.listing.brands}</h2><BrandFilter facets={facets} state={state} className="-mx-2" /></section> : null}
      </div>
    </aside>
  );
}

/** Result count and sorting. Under the desktop width the filters open from here. */
export function FilterBar({ total, facets, hideBrands, hideSale }: { total: number; facets: Facets; hideBrands?: boolean; hideSale?: boolean }) {
  const { t, locale } = useI18n();
  const state = useUrlState();
  const { sp, update, pending } = state;
  const [priceOpen, setPriceOpen] = useState(false);
  const brandCount = (sp.get("marque") ?? "").split(",").filter(Boolean).length;
  const activeCount = FILTER_KEYS.filter((k) => sp.get(k)).length;
  const priced = Boolean(sp.get("min") || sp.get("max"));
  const showBrands = !hideBrands && facets.brands.length > 1;
  const trigger = (on: boolean) => cn("inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-medium transition-colors data-[state=open]:bg-lilas", on ? "bg-ink text-ink-foreground data-[state=open]:text-foreground" : "bg-pale hover:bg-secondary");
  const stock = sp.get("stock") === "1";
  const promo = sp.get("promo") === "1";
  const toggles = (
    <>
      <Toggle on={stock} onClick={() => update({ stock: stock ? null : "1" })}>{t.listing.inStockOnly}</Toggle>
      {hideSale ? null : <Toggle on={promo} onClick={() => update({ promo: promo ? null : "1" })}>{t.listing.onSale}</Toggle>}
    </>
  );

  return (
    <div className="sticky top-[7.75rem] z-30 -mx-4 bg-background px-4 py-2.5 sm:-mx-6 sm:px-6 md:top-16 lg:static lg:mx-0 lg:px-0 lg:pt-0">
      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-2 md:flex lg:hidden" role="group" aria-label={t.listing.filters}>
          <Popover open={priceOpen} onOpenChange={setPriceOpen}>
            <PopoverTrigger className={trigger(priced)}>{t.listing.budget} <ChevronDown className="size-4" aria-hidden /></PopoverTrigger>
            <PopoverContent align="start" className="w-92 rounded-md p-4"><PriceFilter facets={facets} state={state} onDone={() => setPriceOpen(false)} /></PopoverContent>
          </Popover>
          {showBrands ? (
            <Popover>
              <PopoverTrigger className={trigger(brandCount > 0)}>{t.listing.brands}{brandCount ? <span className="price">({brandCount})</span> : null} <ChevronDown className="size-4" aria-hidden /></PopoverTrigger>
              <PopoverContent align="start" className="w-72 rounded-md p-2"><BrandFilter facets={facets} state={state} className="max-h-80 overflow-y-auto" /></PopoverContent>
            </Popover>
          ) : null}
          {toggles}
        </div>
        <Sheet>
          <SheetTrigger className={cn(trigger(activeCount > 0), "md:hidden")}>
            <SlidersHorizontal className="size-4" aria-hidden /> {t.listing.filters}{activeCount ? <span className="price">({activeCount})</span> : null}
          </SheetTrigger>
          <SheetContent side="bottom" className="flex max-h-[88dvh] flex-col gap-0 rounded-t-3xl p-0">
            <SheetHeader className="px-5 pb-2 pt-5">
              <SheetTitle className="text-xl">{t.listing.filters}</SheetTitle>
              <SheetDescription className="sr-only">{t.listing.filterResults}</SheetDescription>
            </SheetHeader>
            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-4">
              <div className="flex flex-wrap gap-2">{toggles}</div>
              <section><h3 className="mb-3 font-semibold">{t.listing.budget}</h3><PriceFilter facets={facets} state={state} /></section>
              {showBrands ? <section><h3 className="mb-2 font-semibold">{t.listing.brands}</h3><BrandFilter facets={facets} state={state} /></section> : null}
            </div>
            <SheetFooter className="flex-row gap-2 border-t p-4">
              {activeCount ? <Button variant="ghost" className="h-12 rounded-full" onClick={() => update(CLEAR)}>{t.listing.clearAll}</Button> : null}
              <SheetClose asChild>
                <Button className="h-12 flex-1 rounded-full text-base">{pending ? <Loader2 className="animate-spin" /> : null} {plural(locale, total, t.listing.showResults)}</Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
        <p className="price flex items-center gap-2 whitespace-nowrap text-[15px] text-muted-foreground max-lg:sr-only lg:text-lg lg:font-medium lg:text-foreground" aria-live="polite">
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {plural(locale, total, t.listing.resultCount)}
        </p>
        <Select value={sp.get("tri") ?? "pertinence"} onValueChange={(v) => update({ tri: v === "pertinence" ? null : v })} dir={locale === "ar" ? "rtl" : "ltr"}>
          <SelectTrigger className="h-11! w-auto min-w-36 rounded-full border-0 bg-pale px-4 text-[15px] font-medium shadow-none hover:bg-secondary ms-auto lg:min-w-44" aria-label={t.listing.sortBy}><SelectValue /></SelectTrigger>
          <SelectContent align="end" position="popper">{SORTS.map((v) => <SelectItem key={v} value={v} className="min-h-10">{t.listing.sort[v]}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
  );
}

export function ActiveFilters({ brands }: { brands: { slug: string; name: string }[] }) {
  const { t } = useI18n();
  const { sp, update } = useUrlState();
  const chips: { label: string; clear: Record<string, string | null> }[] = [];
  const selected = (sp.get("marque") ?? "").split(",").filter(Boolean);
  for (const slug of selected) {
    chips.push({ label: brands.find((b) => b.slug === slug)?.name ?? slug, clear: { marque: selected.filter((s) => s !== slug).join(",") || null } });
  }
  if (sp.get("min") || sp.get("max")) chips.push({ label: `${sp.get("min") ?? "0"} – ${sp.get("max") ?? "∞"} ${t.common.currency}`, clear: { min: null, max: null } });
  if (sp.get("stock")) chips.push({ label: t.listing.inStockOnly, clear: { stock: null } });
  if (sp.get("promo")) chips.push({ label: t.listing.onSale, clear: { promo: null } });
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      {chips.map((c) => (
        <button key={c.label} type="button" onClick={() => update(c.clear)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-input px-3 text-sm hover:bg-pale" aria-label={`${c.label}, ${t.common.close}`}>
          {c.label} <X className="size-3" aria-hidden />
        </button>
      ))}
      <button type="button" onClick={() => update(CLEAR)} className="h-9 px-1 text-sm font-medium underline underline-offset-4">
        {t.listing.clearAll}
      </button>
    </div>
  );
}

/** Empty results: offer a way back instead of a dead end. */
export function EmptyResults({ basePath }: { basePath: string }) {
  const { t } = useI18n();
  const { sp, update } = useUrlState();
  const filtered = FILTER_KEYS.some((k) => sp.get(k));
  return (
    <div className="flex flex-col items-center gap-3 rounded-md bg-pale px-6 py-16 text-center">
      <p className="text-xl font-semibold">{t.listing.empty}</p>
      <p className="max-w-sm text-muted-foreground">{t.listing.emptyHint}</p>
      {filtered ? (
        <Button variant="outline" className="mt-2 h-11 rounded-full bg-white" onClick={() => update(CLEAR)}>{t.listing.resetFilters}</Button>
      ) : basePath !== "/recherche" ? (
        <Button asChild variant="outline" className="mt-2 h-11 rounded-full bg-white"><Link href="/recherche">{t.listing.browseAll}</Link></Button>
      ) : null}
    </div>
  );
}
