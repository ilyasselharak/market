"use client";

import { Check, Link2, Plus, ShoppingBag, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { StandingPhoto } from "@/components/shared/standing-photo";
import { useFitText } from "@/components/store/fit";
import { usePrice } from "@/components/store/price";
import { WhatsAppIcon } from "@/components/store/whatsapp-button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCart } from "@/hooks/use-cart";
import { Link, useI18n, useLocalePath } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { optionsFor, shareHref, type ListItem, type Need } from "@/lib/list";
import { cn } from "@/lib/utils";

export type SheetLine = { need: Need | null; item: ListItem };

type Props = {
  title: string;
  lines: SheetLine[];
  /** Asked for, but the budget does not reach them yet. */
  waiting?: Need[];
  /** In dirhams; null when the list has no limit to show. */
  budget: number | null;
  people: number;
  /** Absent on a list that is only shown (ready-made or received). */
  edit?: { items: ListItem[]; absent: Need[]; onChoose: (need: Need, slug: string) => void; onRemove: (line: SheetLine) => void; onAdd: (need: Need) => void };
  children?: React.ReactNode;
  className?: string;
};

/** The sheet of paper: one ticked line per product, the total under the marker. */
export function ListSheet({ title, lines, waiting = [], budget, people, edit, children, className }: Props) {
  const { t, locale } = useI18n();
  const price = usePrice();
  const fitText = useFitText();
  const lp = useLocalePath();
  const addAll = useCart((s) => s.addAll);
  const [swap, setSwap] = useState<Need | null>(null);
  // Only the lines that have just come in are marked, and only once the visitor has touched something.
  const keys = lines.map((l) => l.item.slug).join(",");
  const [touched, setTouched] = useState(false);
  const [seen, setSeen] = useState({ keys, fresh: [] as string[] });
  if (seen.keys !== keys) {
    const before = seen.keys.split(",");
    setSeen({ keys, fresh: touched ? keys.split(",").filter((k) => !before.includes(k)) : [] });
  }
  useEffect(() => {
    const on = () => setTouched(true);
    const once = { once: true, capture: true };
    document.addEventListener("pointerdown", on, once);
    document.addEventListener("keydown", on, once);
    return () => {
      document.removeEventListener("pointerdown", on, once);
      document.removeEventListener("keydown", on, once);
    };
  }, []);
  const total = lines.reduce((s, l) => s + l.item.price, 0);
  const left = budget == null ? null : budget * 100 - total;

  const link = () => `${location.origin}${lp(shareHref(lines.map((l) => l.item.slug), { people, budget: budget ?? Math.ceil(total / 100) }))}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(link());
      toast(t.list.copied);
    } catch {
      toast(t.list.copyFailed);
    }
  }
  const send = () => window.open(`https://wa.me/?text=${encodeURIComponent(fmt(t.list.shareText, { total: price(total), url: link() }))}`, "_blank", "noopener");

  return (
    <section aria-label={title} className={cn("list-sheet relative bg-white pb-5 pt-10 shadow-sheet sm:pb-6", className)}>
      <h2 className="px-4 text-xl font-extrabold leading-7 sm:ps-16 sm:text-[1.65rem] sm:leading-8">{title}</h2>
      <ul className="mt-3">
        {lines.map((line) => {
          const { item, need } = line;
          const name = localName(locale, item);
          return (
            <li key={`${need}-${item.slug}`} className={cn("grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-3 border-t border-rule py-2 pe-2 ps-4 sm:grid-cols-[2.25rem_3.5rem_minmax(0,1fr)_auto] sm:gap-x-3.5 sm:pe-4 sm:ps-4", seen.fresh.includes(item.slug) && "line-marked")}>
              <Check className="size-5.5 max-sm:hidden" strokeWidth={3} aria-hidden />
              <span className="block h-13">{item.image ? <StandingPhoto imageKey={item.image} className="object-center" /> : null}</span>
              <div className="min-w-0">
                {need ? <p className="text-[15px] font-bold leading-5">{t.list.needs[need]}</p> : null}
                <p className="line-clamp-2 text-sm leading-[1.15rem] text-muted-foreground"><Link href={`/produit/${item.slug}`} prefetch={false} className="hover:text-foreground hover:underline">{name}</Link></p>
              </div>
              <div className="flex items-center gap-0.5">
                <div className="text-end">
                  <p data-line-price={item.price} className="price whitespace-nowrap text-[15px] font-bold sm:text-base">{price(item.price)}</p>
                  {edit && need ? <button type="button" onClick={() => setSwap(need)} aria-label={fmt(t.list.swapNamed, { name: t.list.needs[need] })} className="relative text-sm underline underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-1.5 hover:decoration-2">{t.list.swap}</button> : null}
                </div>
                {edit ? <button type="button" onClick={() => edit.onRemove(line)} aria-label={fmt(t.list.removeNamed, { name: need ? t.list.needs[need] : name })} className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-pale hover:text-foreground"><X className="size-4.5" aria-hidden /></button> : null}
              </div>
            </li>
          );
        })}
        {waiting.map((need) => (
          <li key={need} className="flex min-h-13 items-center gap-3 border-t border-rule py-2 pe-2 ps-4 sm:ps-16 sm:pe-4">
            <span className="min-w-0 flex-1 text-[15px] leading-5"><span className="font-bold">{t.list.needs[need]}</span> <span className="text-muted-foreground">{t.list.over}</span></span>
            {edit ? <button type="button" onClick={() => setSwap(need)} className="h-10 px-1 text-sm underline underline-offset-4">{t.list.pickAnyway}</button> : null}
            {edit ? <button type="button" onClick={() => edit.onAdd(need)} aria-label={fmt(t.list.removeNamed, { name: t.list.needs[need] })} className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-pale hover:text-foreground"><X className="size-4.5" aria-hidden /></button> : null}
          </li>
        ))}
        {!lines.length && !waiting.length ? <li className="border-t border-rule px-4 py-10 text-muted-foreground sm:ps-16">{t.list.empty}</li> : null}
      </ul>

      {edit && edit.absent.length ? (
        <div className="border-t border-rule px-4 pt-3 sm:ps-16">
          <p className="sr-only">{t.list.addNeed}</p>
          <ul className="-me-4 flex gap-2 overflow-x-auto pb-1 pe-4 scrollbar-none">
            {edit.absent.map((need) => (
              <li key={need} className="shrink-0">
                <button type="button" onClick={() => edit.onAdd(need)} className="inline-flex h-10 items-center gap-1 rounded-full border border-input ps-2.5 pe-3.5 text-sm font-medium hover:border-ink hover:bg-pale"><Plus className="size-4" aria-hidden /> {t.list.needs[need]}</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-3 border-t-2 border-ink px-4 pt-4 sm:ps-16 sm:pe-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6" aria-live="polite">
          <p className="display flex items-baseline gap-3 text-[2rem] sm:text-[2.6rem]"><span className="sr-only">{t.list.total}</span><span data-list-total={total} className="marker price">{price(total)}</span></p>
          {left != null ? <p className={cn("price text-[15px]", left < 0 && "font-semibold text-destructive")}>{left < 0 ? fmt(t.list.above, { amount: price(-left) }) : fmt(t.list.left, { amount: price(left) })}</p> : null}
        </div>
        <div className="mt-4 flex gap-2 sm:gap-2.5">
          <button
            type="button"
            disabled={!lines.length}
            onClick={() => addAll(lines.map(({ item }) => ({ productId: item.id, slug: item.slug, name: localName(locale, item), price: item.price, imageKey: item.image, maxQuantity: item.stock })))}
            className="inline-flex h-13 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-3 text-[15px] max-[359px]:px-1.5 max-[359px]:text-sm sm:px-6 sm:text-base font-semibold text-primary-foreground hover:bg-brand-strong disabled:opacity-40"
          >
            <ShoppingBag className="size-5 shrink-0 max-[359px]:hidden" aria-hidden /> {t.list.allToCart}
          </button>
          <button type="button" disabled={!lines.length} onClick={send} aria-label={t.list.sendWhatsapp} title={t.list.sendWhatsapp} className="inline-flex size-13 shrink-0 items-center justify-center rounded-full bg-success-strong text-white disabled:opacity-40"><WhatsAppIcon className="size-5.5" /></button>
          <button type="button" disabled={!lines.length} onClick={copy} aria-label={t.list.copyLink} title={t.list.copyLink} className="inline-flex size-13 shrink-0 items-center justify-center rounded-full border-2 border-input hover:border-ink disabled:opacity-40"><Link2 className="size-5.5" aria-hidden /></button>
        </div>
        {children}
      </div>

      {edit ? (
        <Dialog open={swap != null} onOpenChange={(open) => !open && setSwap(null)}>
          {swap ? (
            <DialogContent className="flex max-h-[85dvh] flex-col gap-0 rounded-md p-0 text-base sm:max-w-xl">
              <DialogHeader className="gap-1 p-5 pb-3">
                <DialogTitle className="text-2xl font-extrabold leading-8">{t.list.needs[swap]}</DialogTitle>
                <DialogDescription className="text-[15px] text-muted-foreground">{t.list.swapHint}</DialogDescription>
              </DialogHeader>
              <ul className="overflow-y-auto pb-3">
                {optionsFor(edit.items, swap, people).map(({ item, suited }) => {
                  const now = lines.find((l) => l.need === swap)?.item;
                  const current = now?.slug === item.slug;
                  const diff = now ? item.price - now.price : 0;
                  return (
                    <li key={item.slug} className="border-t border-rule">
                      <button type="button" aria-pressed={current} onClick={() => { edit.onChoose(swap, item.slug); setSwap(null); }} className={cn("grid w-full grid-cols-[3.75rem_minmax(0,1fr)_auto] items-center gap-3.5 px-5 py-2.5 text-start hover:bg-pale", current && "bg-fluo hover:bg-fluo")}>
                        <span className="block h-15">{item.image ? <StandingPhoto imageKey={item.image} className="object-center" /> : null}</span>
                        <span className="min-w-0">
                          <span className="line-clamp-2 text-[15px] font-medium leading-5">{localName(locale, item)}</span>
                          {item.fit ? <span className={cn("block text-sm", suited ? "text-muted-foreground" : "font-medium text-destructive", current && "text-foreground")}>{fitText(item.fit)}</span> : null}
                        </span>
                        <span className="text-end">
                          <span className="price block whitespace-nowrap font-bold">{price(item.price)}</span>
                          {now && !current ? <span className="price block whitespace-nowrap text-sm text-muted-foreground">{diff === 0 ? t.list.samePrice : fmt(diff > 0 ? t.list.more : t.list.less, { amount: price(Math.abs(diff)) })}</span> : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </DialogContent>
          ) : null}
        </Dialog>
      ) : null}
    </section>
  );
}
