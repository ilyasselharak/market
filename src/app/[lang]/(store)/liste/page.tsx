import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { KitGrid } from "@/components/store/kit-grid";
import { FixedList, ListBuilder } from "@/components/store/list-builder";
import { getDictionary, getLocale } from "@/i18n/server";
import { BUDGET, clampBudget, HOUSEHOLDS, type ListItem, type Need } from "@/lib/list";
import { localizedMetadata } from "@/lib/seo-server";
import { getListItems } from "@/server/queries/storefront";
import { getSeoSettings } from "@/server/queries/seo";

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const [t, seo, query] = await Promise.all([getDictionary(), getSeoSettings(), searchParams]);
  // A received list is a private view of the same page.
  return localizedMetadata({ title: t.list.metaTitle, description: t.list.metaDescription, path: "/liste", noIndex: Boolean(query.i), seo });
}

/** Reads ?i=slug,slug&p=4&b=12000. Unknown or sold-out products are simply left out. */
function received(query: Awaited<Search>, items: ListItem[]) {
  if (typeof query.i !== "string") return null;
  const seen = new Set<Need>();
  const lines = [...new Set(query.i.split(",").slice(0, 40))].flatMap((slug) => {
    const item = items.find((x) => x.slug === slug);
    if (!item) return [];
    const need = item.need && !seen.has(item.need) ? item.need : null;
    if (need) seen.add(need);
    return [{ need, item }];
  });
  if (!lines.length) return null;
  const people = HOUSEHOLDS.find((n) => n === Number(query.p)) ?? 4;
  const b = Number(query.b);
  const budget = Number.isFinite(b) && b > 0 ? clampBudget(b) : BUDGET.max;
  return {
    lines, people, budget,
    state: { people, budget, needs: [...seen], locked: Object.fromEntries(lines.filter((l) => l.need).map((l) => [l.need, l.item.slug])), extras: lines.filter((l) => !l.need).map((l) => l.item.slug) },
  };
}

export default async function ListPage({ searchParams }: { searchParams: Search }) {
  const [items, locale, query] = await Promise.all([getListItems(), getLocale(), searchParams]);
  const t = await getDictionary(locale);
  const shared = received(query, items);
  return (
    <>
      <div className="bg-lilas pb-10 pt-5 sm:pb-16">
        <div className="container-page">
          <Breadcrumbs items={[{ name: t.list.title, path: "/liste" }]} />
          <div className="mt-5">
            {shared ? (
              <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:gap-16">
                <div className="lg:pt-8">
                  <h1 className="display text-[2.4rem] sm:text-[3.6rem]">{t.list.receivedTitle}</h1>
                  <p className="mt-4 max-w-lg text-lg leading-8">{t.list.receivedText}</p>
                </div>
                <FixedList title={t.list.sheetTitle} {...shared} budget={null} />
              </div>
            ) : (
              <ListBuilder items={items}>
                <h1 className="display text-[2.4rem] sm:text-[3.6rem]">{t.list.pageTitle}</h1>
                <p className="mt-4 max-w-lg text-lg leading-8">{t.list.pageText}</p>
              </ListBuilder>
            )}
          </div>
        </div>
      </div>
      <section className="container-page py-10 sm:py-16" aria-labelledby="kits">
        <h2 id="kits" className="display mb-6 text-[2rem] sm:text-[2.75rem]">{t.home.kitsTitle}</h2>
        <KitGrid items={items} locale={locale} t={t} />
      </section>
    </>
  );
}
