import { StandingPhoto } from "@/components/shared/standing-photo";
import { Link } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { plural } from "@/i18n/fmt";
import { buildList, KITS, KIT_SLUGS, type KitSlug, type ListItem } from "@/lib/list";
import { formatPrice } from "@/lib/money";

/** The ready-made lists, priced with today's products. */
export function KitGrid({ items, locale, t, except }: { items: ListItem[]; locale: Locale; t: Dictionary; except?: KitSlug }) {
  return (
    <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(17rem,1fr))]">
      {KIT_SLUGS.filter((k) => k !== except).map((kit) => {
        const { lines, total } = buildList({ items, ...KITS[kit] });
        if (!lines.length) return null;
        return (
          <li key={kit} className="list-sheet group relative flex flex-col bg-pale px-5 pb-5 pt-10 transition-colors hover:bg-lilas">
            <h3 className="text-[1.4rem] font-extrabold leading-7"><Link href={`/liste/${kit}`} className="after:absolute after:inset-0">{t.kits[kit].name}</Link></h3>
            <p className="mt-1 leading-6 text-muted-foreground">{t.kits[kit].short}</p>
            <ul className="my-5 grid grid-cols-4 items-end gap-2.5" aria-hidden>
              {lines.slice(0, 8).map(({ item }) => <li key={item.slug} className="h-14">{item.image ? <StandingPhoto imageKey={item.image} /> : null}</li>)}
            </ul>
            <p className="price mt-auto flex items-baseline justify-between gap-3 border-t-2 border-ink pt-3"><span className="text-[15px]">{plural(locale, lines.length, t.list.appliances)}</span><span className="font-heading text-2xl font-extrabold">{formatPrice(total, locale)}</span></p>
          </li>
        );
      })}
    </ul>
  );
}
