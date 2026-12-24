import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBand } from "@/components/store/page-band";
import { budgetPath, isRoom } from "@/lib/budget/rooms";
import { formatPrice } from "@/lib/money";
import { ProductDescription } from "@/components/store/product-description";
import { ProductListing } from "@/components/store/product-listing";
import { Link } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { getCategoryBySlug, getNavCategories, listProducts } from "@/server/queries/catalog";
import { getSeoSettings } from "@/server/queries/seo";
import { parseListingParams } from "@/lib/listing-params";
import { keywordList, pagedPath, pagedTitle } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { imageUrl } from "@/lib/images";
import { truncate } from "@/lib/utils";

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/categorie/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [category, seo, locale] = await Promise.all([getCategoryBySlug(slug), getSeoSettings(), getLocale()]);
  if (!category) return {};
  const t = await getDictionary(locale);
  const { hasFilters, page } = parseListingParams(await searchParams);
  const meta = category.seo;
  const name = localName(locale, category);
  const ogKey = meta.ogImageKey ?? category.imageKey;
  const fallbackDesc = fmt(t.listing.categoryDescription, { name: locale === "fr" ? name.toLowerCase() : name, site: locale === "ar" ? t.brand.name : seo.siteName });
  // Arabic pages use the Arabic SEO fields from Admin → SEO, else Arabic fallbacks (never the French text).
  const title = locale === "ar" ? meta.titleAr || fmt(t.listing.categoryTitle, { name }) : category.metaTitle ?? fmt(t.listing.categoryTitle, { name });
  const description = locale === "ar" ? meta.metaDescriptionAr || fallbackDesc : category.metaDescription ?? (category.description ? truncate(category.description, 160) : fallbackDesc);
  return localizedMetadata({
    title: pagedTitle(title, page, t.listing.pageSuffix),
    description,
    path: pagedPath(`/categorie/${category.slug}`, page),
    // A custom canonical only applies to the unfiltered first page.
    canonical: page && page > 1 ? null : meta.canonicalUrl,
    image: ogKey ? imageUrl(ogKey, 1200) : undefined,
    imageAlt: meta.imageAlt,
    keywords: keywordList(locale === "ar" ? meta.keywordsAr : meta.keywords),
    ogTitle: locale === "ar" ? null : meta.ogTitle,
    ogDescription: locale === "ar" ? null : meta.ogDescription,
    // Filtered/sorted variants stay out of the index; pagination stays indexable.
    noIndex: hasFilters || meta.noindex,
    noFollow: meta.nofollow,
    seo,
  });
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[lang]/categorie/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const [category, nav, locale] = await Promise.all([getCategoryBySlug(slug), getNavCategories(), getLocale()]);
  if (!category) notFound();
  const t = await getDictionary(locale);

  const { hasFilters, ...listing } = parseListingParams(sp);
  const result = await listProducts({ ...listing, categoryId: category.id, includeChildCategories: category.children.map((c) => c.id) });
  // Out-of-range pagination is a real 404, not an empty 200 page.
  if ((listing.page ?? 1) > result.pageCount) notFound();
  const meta = category.seo;
  const name = localName(locale, category);
  const firstPage = (listing.page ?? 1) === 1 && !hasFilters;
  const intro = locale === "ar" ? meta.metaDescriptionAr : category.description;
  const longText = locale === "ar" ? meta.descriptionAr : meta.longDescription;
  const h1 = locale === "ar" ? name : meta.h1 || name;

  // The budget room this category belongs to: links to its combinations (/budget/<amount>/<room>).
  const roomSlug = category.parent?.slug ?? category.slug;
  const room = isRoom(roomSlug) && roomSlug !== "toute-la-maison" ? roomSlug : null;
  const crumbs = [
    ...(category.parent ? [{ name: localName(locale, category.parent), path: `/categorie/${category.parent.slug}` }] : []),
    { name, path: `/categorie/${category.slug}` },
  ];

  return (
    <>
      <PageBand crumbs={crumbs} title={h1} text={intro} photo={category.imageKey}>
        {category.children.length ? (
          <nav aria-label={t.listing.subcategories}>
            <ul className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
              {category.children.map((c) => (
                <li key={c.id} className="shrink-0">
                  <Link href={`/categorie/${c.slug}`} className="inline-flex h-11 items-center rounded-full bg-white px-4 text-[15px] font-medium hover:bg-fluo">{localName(locale, c)}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </PageBand>
      {room ? (
        <div className="border-b bg-background">
          <nav aria-label={t.budget.filterLabel} className="container-page flex items-center gap-3 overflow-x-auto py-3 scrollbar-none">
            <span className="shrink-0 text-[15px] font-semibold">{t.budget.categoryStrip}</span>
            <ul dir="ltr" className="flex gap-2">
              {[2000, 5000, 10000, 20000].map((a) => (
                <li key={a} className="shrink-0">
                  <Link href={budgetPath(a, room)} className="price inline-flex h-10 items-center rounded-md border-2 border-ink/15 px-3 text-[15px] font-semibold tabular-nums hover:border-ink hover:bg-fluo">{formatPrice(a * 100, locale)}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      ) : null}
      <div className="container-page pb-12 pt-3">
        <ProductListing result={result} basePath={`/categorie/${category.slug}`} searchParams={sp} />

        {/* SEO copy: only on the first, unfiltered page to avoid duplicate content across pages. */}
        {firstPage && longText ? (
          <section className="mt-14 grid gap-4 rounded-md bg-pale p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12">
            <h2 className="display text-[1.6rem] sm:text-[2rem]">{fmt(t.listing.buyingGuide, { name })}</h2>
            {/* Same renderer as product descriptions: ### headings, lists, **bold**, internal links. */}
            <div className="max-w-[70ch]"><ProductDescription text={longText} /></div>
          </section>
        ) : null}

        {/* Internal links to the other departments (crawlable, helps shoppers who landed from search). */}
        <nav aria-label={t.header.allCategories} className="mt-12">
          <h2 className="text-lg font-semibold">{t.header.allCategories}</h2>
          <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
            {nav.filter((c) => c.id !== category.id).map((c) => (
              <li key={c.id}><Link href={`/categorie/${c.slug}`} className="inline-block py-1.5 underline-offset-4 hover:underline">{localName(locale, c)}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
