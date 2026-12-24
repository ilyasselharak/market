import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBand } from "@/components/store/page-band";
import { ProductListing } from "@/components/store/product-listing";
import { listProducts } from "@/server/queries/catalog";
import { parseListingParams } from "@/lib/listing-params";
import { pagedPath, pagedTitle } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getSeoSettings } from "@/server/queries/seo";
import { getDictionary } from "@/i18n/server";


export async function generateMetadata({ searchParams }: PageProps<"/[lang]/promotions">): Promise<Metadata> {
  const [{ hasFilters, page }, seo, t] = await Promise.all([searchParams.then(parseListingParams), getSeoSettings(), getDictionary()]);
  return localizedMetadata({
    title: pagedTitle(t.listing.promotionsMetaTitle, page, t.listing.pageSuffix),
    description: t.listing.promotionsMetaDescription,
    path: pagedPath("/promotions", page),
    noIndex: hasFilters,
    seo,
  });
}

export default async function PromotionsPage({ searchParams }: PageProps<"/[lang]/promotions">) {
  const sp = await searchParams;
  const t = await getDictionary();
  const { hasFilters: _h, ...listing } = parseListingParams(sp);
  const result = await listProducts({ ...listing, onSale: true });
  // Out-of-range pagination is a real 404, not an empty 200 page.
  if ((listing.page ?? 1) > result.pageCount) notFound();
  return (
    <>
      <PageBand crumbs={[{ name: t.listing.promotionsTitle, path: "/promotions" }]} title={t.listing.promotionsTitle} text={t.listing.promotionsIntro} photo={result.items.find((p) => p.stock > 0)?.images[0]?.key} />
      <div className="container-page pb-12 pt-3"><ProductListing result={result} basePath="/promotions" searchParams={sp} hideSale /></div>
    </>
  );
}
