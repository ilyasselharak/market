import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/shared/json-ld";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { KitGrid } from "@/components/store/kit-grid";
import { FixedList } from "@/components/store/list-builder";
import { localizePath, localName } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { buildList, KITS, KIT_SLUGS, type KitSlug } from "@/lib/list";
import { formatPrice } from "@/lib/money";
import { itemListJsonLd } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getListItems } from "@/server/queries/storefront";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;
export const dynamicParams = false;

export function generateStaticParams() {
  return KIT_SLUGS.map((kit) => ({ kit }));
}

const isKit = (v: string): v is KitSlug => v in KITS;

export async function generateMetadata({ params }: PageProps<"/[lang]/liste/[kit]">): Promise<Metadata> {
  const { kit } = await params;
  if (!isKit(kit)) return {};
  const [t, seo] = await Promise.all([getDictionary(), getSeoSettings()]);
  return localizedMetadata({ title: t.kits[kit].metaTitle, description: t.kits[kit].metaDescription, path: `/liste/${kit}`, seo });
}

export default async function KitPage({ params }: PageProps<"/[lang]/liste/[kit]">) {
  const { kit } = await params;
  if (!isKit(kit)) notFound();
  const [items, locale, seo] = await Promise.all([getListItems(), getLocale(), getSeoSettings()]);
  const t = await getDictionary(locale);
  const text = t.kits[kit];
  const state = KITS[kit];
  const { lines, total } = buildList({ items, ...state });
  return (
    <>
      {seo.sdItemList && lines.length ? <JsonLd data={itemListJsonLd(lines.map(({ item }) => ({ path: localizePath(locale, `/produit/${item.slug}`), name: localName(locale, item) })), seo)} /> : null}
      <div className="bg-lilas pb-10 pt-5 sm:pb-16">
        <div className="container-page">
          <Breadcrumbs items={[{ name: t.list.title, path: "/liste" }, { name: text.name, path: `/liste/${kit}` }]} />
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:gap-16">
            <div className="lg:sticky lg:top-32 lg:pt-8">
              <h1 className="display text-[2.4rem] sm:text-[3.6rem]">{text.title}</h1>
              <p className="price mt-4 text-lg font-semibold">{fmt(t.list.kitSummary, { count: plural(locale, lines.length, t.list.appliances), total: formatPrice(total, locale) })}</p>
              {text.body.map((p) => <p key={p} className="mt-4 max-w-[60ch] leading-7 sm:text-[17px] sm:leading-8">{p}</p>)}
            </div>
            <FixedList title={text.name} lines={lines} people={state.people} budget={state.budget} state={state} />
          </div>
        </div>
      </div>
      <section className="container-page py-10 sm:py-16" aria-labelledby="kits">
        <h2 id="kits" className="display mb-6 text-[2rem] sm:text-[2.75rem]">{t.list.otherKits}</h2>
        <KitGrid items={items} locale={locale} t={t} except={kit} />
      </section>
    </>
  );
}
