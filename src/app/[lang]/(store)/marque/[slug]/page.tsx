import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBand } from "@/components/store/page-band";
import { ProductListing } from "@/components/store/product-listing";
import { getActiveBrands, getBrandBySlug, listProducts } from "@/server/queries/catalog";
import { parseListingParams } from "@/lib/listing-params";
import { pagedPath, pagedTitle } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getSeoSettings } from "@/server/queries/seo";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/marque/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [brand, seo, locale, stocked] = await Promise.all([getBrandBySlug(slug), getSeoSettings(), getLocale(), getActiveBrands()]);
  if (!brand) return {};
  const t = await getDictionary(locale);
  const { hasFilters, page } = parseListingParams(await searchParams);
  const fr = locale === "fr";
  return localizedMetadata({
    title: pagedTitle((fr ? brand.metaTitle : null) ?? fmt(t.listing.brandTitle, { name: brand.name }), page, t.listing.pageSuffix),
    description: (fr ? brand.metaDescription : null) ?? fmt(t.listing.brandDescription, { name: brand.name, site: fr ? seo.siteName : t.brand.name }),
    path: pagedPath(`/marque/${brand.slug}`, page),
    // No active product = near-empty page: noindex, follow (indexed again automatically once stocked).
    noIndex: hasFilters || !stocked.some((b) => b.slug === brand.slug),
    seo,
  });
}

export default async function BrandPage({ params, searchParams }: PageProps<"/[lang]/marque/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();
  const { hasFilters: _h, brandSlugs: _b, ...listing } = parseListingParams(sp);
  const result = await listProducts({ ...listing, brandId: brand.id });
  // Out-of-range pagination is a real 404, not an empty 200 page.
  if ((listing.page ?? 1) > result.pageCount) notFound();
  return (
    <>
      <PageBand crumbs={[{ name: brand.name, path: `/marque/${brand.slug}` }]} title={brand.name} text={(await getLocale()) === "fr" ? brand.description : null} photo={result.items.find((p) => p.stock > 0)?.images[0]?.key} />
      <div className="container-page pb-12 pt-3"><ProductListing result={result} basePath={`/marque/${brand.slug}`} searchParams={sp} hideBrands /></div>
    </>
  );
}
