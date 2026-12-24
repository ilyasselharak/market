import { BudgetForm } from "@/components/budget/budget-form";
import { Receipt } from "@/components/budget/receipt";
import { ROOM_ICONS } from "@/components/shared/category-icon";
import { ProductRail } from "@/components/store/product-card";
import { Link } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { budgetPath, ROOM_SLUGS, slotsFor } from "@/lib/budget/rooms";
import { solveBudget } from "@/lib/budget/solver";
import { poolFor } from "@/lib/budget/types";
import { imageUrl } from "@/lib/images";
import { formatPrice } from "@/lib/money";
import { keywordList } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getCategoryNames } from "@/server/queries/budget";
import { getHomeCollections } from "@/server/queries/catalog";
import { getSeoSettings } from "@/server/queries/seo";
import { getBudgetPool } from "@/server/queries/storefront";

export const revalidate = 600;

const PREVIEW = { amount: 5000, room: "cuisine" } as const;
const BOARD_AMOUNTS = [2000, 5000, 10000, 20000] as const;

export async function generateMetadata() {
  const [seo, locale] = await Promise.all([getSeoSettings(), getLocale()]);
  const t = await getDictionary(locale);
  const ogKey = seo.homeOgImageKey || seo.ogImageKey;
  // Homepage SEO is edited in Admin → SEO → Page d'accueil (French and Arabic); empty = built-in text.
  const ar = locale === "ar";
  return localizedMetadata({
    title: ar ? seo.homeTitleAr || `${t.home.metaTitle} | ${t.brand.name}` : seo.homeTitle || `${t.home.metaTitle} | ${t.brand.name}`,
    absoluteTitle: true,
    description: ar ? seo.homeDescriptionAr || t.home.metaDescription : seo.homeDescription || t.home.metaDescription,
    path: "/",
    keywords: ar ? keywordList(seo.homeKeywordsAr, seo.defaultKeywordsAr) : keywordList(seo.homeKeywords, seo.defaultKeywords),
    image: ogKey ? imageUrl(ogKey, 1200) : undefined,
    ogTitle: ar ? seo.homeOgTitleAr || seo.ogTitleAr : seo.homeOgTitle || seo.ogTitle,
    ogDescription: ar ? seo.homeOgDescriptionAr || seo.ogDescriptionAr : seo.homeOgDescription || seo.ogDescription,
    seo,
  });
}

export default async function HomePage() {
  const locale = await getLocale();
  const [t, pool, names, collections, seo] = await Promise.all([getDictionary(locale), getBudgetPool(), getCategoryNames(locale), getHomeCollections(), getSeoSettings()]);
  const ar = locale === "ar";
  const price = (c: number) => formatPrice(c, locale);

  const previewSlots = slotsFor(PREVIEW.room);
  const previewPool = poolFor(pool, previewSlots.map((s) => s.category));
  const preview = solveBudget(previewPool, previewSlots, PREVIEW.amount * 100, { maxCombinations: 1 }).combinations[0];

  // Cheapest product of each room: where a budget for that room starts.
  const minOf = (room: (typeof ROOM_SLUGS)[number]) => {
    const cats = slotsFor(room).map((s) => s.category);
    const prices = pool.filter((p) => cats.includes(p.category)).map((p) => p.price);
    return prices.length ? Math.min(...prices) : null;
  };

  const h1 = (ar ? seo.homeH1Ar : seo.homeH1) || t.home.heroTitle;
  const seoText = ar ? seo.homeSeoTextAr : seo.homeSeoText;
  const seoParagraphs = seoText ? seoText.split(/\n{2,}/) : [t.home.seoText1, t.home.seoText2];
  const steps = [
    [t.home.steps.amountTitle, t.home.steps.amountText],
    [t.home.steps.comboTitle, t.home.steps.comboText],
    [t.home.steps.orderTitle, t.home.steps.orderText],
  ] as const;

  return (
    <>
      <section className="bg-pale pb-10 pt-6 sm:pb-16 sm:pt-10" aria-labelledby="home-h1">
        <div className="container-page grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-16">
          <div className="min-w-0 max-w-2xl">
            <h1 id="home-h1" className="display text-[clamp(2.7rem,8vw,5.4rem)]">{h1}</h1>
            <p className="mt-4 max-w-[36rem] text-[17px] leading-7 sm:text-xl sm:leading-8">{t.home.heroText}</p>
            <BudgetForm className="mt-7" />
          </div>
          {preview ? (
            <div className="min-w-0 lg:pt-4">
              <p className="mb-3 text-[15px] font-medium text-muted-foreground">
                {fmt(t.home.previewTitle, { amount: price(PREVIEW.amount * 100), room: t.budget.rooms[PREVIEW.room] })}
              </p>
              <Receipt combo={preview} index={1} budget={PREVIEW.amount * 100} pool={previewPool} categoryNames={names} headingLevel="h2" />
              <Link href={budgetPath(PREVIEW.amount, PREVIEW.room)} className="mt-4 inline-flex min-h-11 items-center text-[15px] font-semibold text-brand underline decoration-2 underline-offset-4">
                {t.home.previewMore}
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <section className="container-page py-12 sm:py-16" aria-labelledby="home-board">
        <h2 id="home-board" className="display text-[2rem] sm:text-[2.9rem]">{t.home.landingsTitle}</h2>
        <p className="mt-2 max-w-[60ch] text-muted-foreground">{t.home.roomsText}</p>
        <ul className="mt-6 border-t-2 border-ink">
          {ROOM_SLUGS.map((room) => {
            const Icon = ROOM_ICONS[room];
            const min = minOf(room);
            return (
              <li key={room} className="grid gap-3 border-b border-dashed border-input py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                <div className="flex items-center gap-3">
                  <Icon className="size-6 shrink-0" aria-hidden />
                  <div className="min-w-0">
                    <h3 className="text-[1.15rem] font-semibold leading-6">
                      {room === "toute-la-maison" ? t.budget.rooms[room] : <Link href={`/categorie/${room}`} className="hover:underline">{t.budget.rooms[room]}</Link>}
                    </h3>
                    {min !== null ? <p className="text-sm text-muted-foreground">{fmt(t.home.fromPrice, { amount: price(min) })}</p> : null}
                  </div>
                </div>
                <ul dir="ltr" className="flex flex-wrap gap-2 sm:justify-end">
                  {BOARD_AMOUNTS.map((a) => (
                    <li key={a}>
                      <Link
                        href={budgetPath(a, room)}
                        className="price inline-flex h-10 items-center rounded-md border-2 border-ink/15 px-3 text-[15px] font-semibold tabular-nums hover:border-ink hover:bg-fluo"
                        aria-label={`${price(a * 100)} ${t.budget.roomsIn[room]}`}
                      >
                        {price(a * 100)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-ink py-12 text-ink-foreground sm:py-16" aria-labelledby="home-how">
        <div className="container-page">
          <h2 id="home-how" className="display text-[2rem] sm:text-[2.9rem]">{t.home.howTitle}</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title} className="border-t border-dashed border-ink-foreground/40 pt-4">
                <span className="ticket-figure text-4xl text-fluo" aria-hidden>{i + 1}</span>
                <h3 className="mt-2 text-xl font-semibold">{title}</h3>
                <p className="mt-2 max-w-[38ch] leading-7 text-ink-foreground/80">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {collections.deals.length ? (
        <section className="container-page py-12 sm:py-16" aria-labelledby="home-deals">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
            <h2 id="home-deals" className="display text-[2rem] sm:text-[2.9rem]">{t.home.dealsTitle}</h2>
            <Link href="/promotions" className="py-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">{t.home.dealsLink}</Link>
            <p className="w-full text-muted-foreground">{t.home.dealsText}</p>
          </div>
          <ProductRail products={collections.deals} />
        </section>
      ) : null}

      <section className="border-t bg-pale" aria-labelledby="home-seo">
        <div className="container-page max-w-3xl py-12">
          <h2 id="home-seo" className="text-2xl font-semibold">{(ar ? seo.homeSeoHeadingAr : seo.homeSeoHeading) || t.home.seoTitle}</h2>
          {seoParagraphs.map((p, i) => <p key={i} className="mt-4 leading-7 text-foreground/85">{p}</p>)}
        </div>
      </section>
    </>
  );
}
