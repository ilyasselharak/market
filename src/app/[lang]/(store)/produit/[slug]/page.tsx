import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, ChevronDown, RotateCcw, ShieldCheck, Truck, Wallet } from "lucide-react";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductBuyBox } from "@/components/store/product-buy-box";
import { ProductDescription } from "@/components/store/product-description";
import { ProductRail } from "@/components/store/product-card";
import { RecentlyViewed, TrackRecentlyViewed } from "@/components/store/saved-products";
import { Price } from "@/components/store/price";
import { FactTable } from "@/components/store/facts";
import { FitLine } from "@/components/store/fit";
import { ListButton } from "@/components/store/list-button";
import { factsOf } from "@convex/lib/facts";
import { fitOf } from "@convex/lib/fit";
import { StandingPhoto } from "@/components/shared/standing-photo";
import { JsonLd } from "@/components/shared/json-ld";
import { Link } from "@/i18n/client";
import { localizePath, localName } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { getProductBySlug, getRelatedProducts } from "@/server/queries/catalog";
import { getSettings } from "@/server/queries/settings";
import { getSeoSettings } from "@/server/queries/seo";
import { NEEDS, needOf } from "@/lib/list";
import { getStockCards } from "@/server/queries/storefront";
import { keywordList, productJsonLd, urlFor } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { imageUrl } from "@/lib/images";
import { discountPercent, formatPrice } from "@/lib/money";
import { cn, truncate } from "@/lib/utils";

type Spec = { label: string; value: string };

// ISR: rendered on first visit, cached, and refreshed when the catalog tag is invalidated
export const revalidate = 600;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/produit/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [product, seo, locale] = await Promise.all([getProductBySlug(slug), getSeoSettings(), getLocale()]);
  if (!product) return {};
  const t = await getDictionary(locale);
  const meta = product.seo;
  const name = localName(locale, product);
  const ogKey = meta.ogImageKey ?? product.images[0]?.key;
  const fallbackDesc = truncate(fmt(t.product.metaDescription, { name: product.brand && !name.includes(product.brand.name) ? `${name} ${product.brand.name}` : name, price: formatPrice(product.price, locale) }), 160);
  // Arabic pages use the Arabic SEO fields from Admin → SEO, else Arabic fallbacks.
  return localizedMetadata({
    title: locale === "ar" ? meta.titleAr || fmt(t.product.metaTitle, { name }) : product.metaTitle ?? fmt(t.product.metaTitle, { name }),
    description: locale === "ar" ? meta.metaDescriptionAr || fallbackDesc : product.metaDescription ?? fallbackDesc,
    path: `/produit/${product.slug}`,
    canonical: meta.canonicalUrl,
    image: ogKey ? imageUrl(ogKey, 1200) : undefined,
    imageAlt: meta.ogImageKey ? undefined : (product.images[0]?.alt ?? name),
    keywords: keywordList(locale === "ar" ? meta.keywordsAr : meta.keywords),
    ogTitle: locale === "ar" ? null : meta.ogTitle,
    ogDescription: locale === "ar" ? null : meta.ogDescription,
    noIndex: meta.noindex,
    noFollow: meta.nofollow,
    seo,
  });
}

export default async function ProductPage({ params }: PageProps<"/[lang]/produit/[slug]">) {
  const { slug } = await params;
  const [product, locale] = await Promise.all([getProductBySlug(slug), getLocale()]);
  if (!product) notFound();

  const [related, settings, seo, t, cards] = await Promise.all([getRelatedProducts(product.id, product.categoryId, product.brandId), getSettings(), getSeoSettings(), getDictionary(locale), getStockCards()]);
  const meta = product.seo;
  const ar = locale === "ar";
  const name = localName(locale, product);
  const specs = (Array.isArray(product.specs) ? product.specs : []) as Spec[];
  const off = discountPercent(product.price, product.compareAtPrice);
  const lowStock = product.stock > 0 && product.stock <= product.lowStockThreshold;
  const freeShipping = settings.freeShippingThreshold > 0 && product.price >= settings.freeShippingThreshold;
  const publicUrl = urlFor(localizePath(locale, `/produit/${product.slug}`), seo);
  const price = (c: number) => formatPrice(c, locale);
  // Arabic description when written; otherwise the French text, marked as such.
  const description = ar && meta.descriptionAr ? { text: meta.descriptionAr, lang: undefined } : product.description ? { text: product.description, lang: ar ? "fr" : undefined } : null;
  const faq = (product.faq ?? [])
    .map((f) => ({ q: ar ? f.questionAr || null : f.question, a: ar ? f.answerAr || null : f.answer }))
    .filter((f): f is { q: string; a: string } => Boolean(f.q && f.a));
  const warranty = product.warrantyMonths
    ? fmt(t.product.warranty, { duration: product.warrantyMonths % 12 === 0 ? plural(locale, product.warrantyMonths / 12, t.product.years) : plural(locale, product.warrantyMonths, t.product.months) })
    : null;

  const crumbs = [
    ...(product.category?.parent ? [{ name: localName(locale, product.category.parent), path: `/categorie/${product.category.parent.slug}` }] : []),
    ...(product.category ? [{ name: localName(locale, product.category), path: `/categorie/${product.category.slug}` }] : []),
    { name, path: `/produit/${product.slug}` },
  ];

  const figures = factsOf(product);
  const fit = fitOf({ name: product.name, category: product.category?.slug ?? null, facts: figures });
  const need = needOf({ name: product.name, category: product.category?.slug ?? null });
  // What else a home needs, at the price level of this product: one model per need, most important first.
  const rest = NEEDS.filter((n) => n !== need).slice(0, 8).flatMap((n) => {
    const options = cards.filter((c) => needOf(c) === n).sort((x, y) => x.price - y.price);
    const own = cards.filter((c) => needOf(c) === need).sort((x, y) => x.price - y.price);
    const rank = own.length > 1 ? Math.max(0, own.findIndex((c) => c.id === product.id)) / (own.length - 1) : 0.3;
    return options.length ? [options[Math.round(rank * (options.length - 1))]] : [];
  }).slice(0, 4);
  const facts = [
    { icon: Truck, label: freeShipping ? t.product.freeDelivery : t.trust.deliveryTitle, hint: freeShipping ? t.trust.deliveryTitle : t.product.deliveryByCity },
    ...(settings.codEnabled ? [{ icon: Wallet, label: t.product.cod, hint: t.trust.codText }] : []),
    ...(warranty ? [{ icon: ShieldCheck, label: warranty, hint: t.trust.warrantyTitle }] : []),
    ...(seo.returnDays > 0 ? [{ icon: RotateCcw, label: fmt(t.product.returns, { days: seo.returnDays }), hint: null }] : []),
  ];
  const short = ar ? meta.shortDescriptionAr : product.shortDescription;

  return (
    <div>
      {seo.sdProduct ? (
        <JsonLd
          data={productJsonLd(
            {
              name,
              url: meta.canonicalUrl ? urlFor(meta.canonicalUrl, seo) : publicUrl,
              sku: product.sku,
              description: (ar ? meta.shortDescriptionAr || meta.descriptionAr : null) || product.shortDescription || product.description,
              price: product.price,
              stock: product.stock,
              images: product.images.map((i) => imageUrl(i.key, 1200)),
              brand: product.brand?.name,
              category: product.category ? localName(locale, product.category) : null,
              warrantyMonths: product.warrantyMonths,
              shippingFee: settings.shippingFee,
              freeShippingThreshold: settings.freeShippingThreshold,
            },
            seo,
          )}
        />
      ) : null}
      <TrackRecentlyViewed productId={product.id} />
      <div className="container-page py-4 sm:py-6">
        <Breadcrumbs items={crumbs} />

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
          <div className="lg:sticky lg:top-24 lg:self-start xl:top-36">
            <ProductGallery images={product.images.map((i) => ({ key: i.key, alt: (ar && i.altAr) || i.alt }))} name={name} />
          </div>

          <div className="lg:py-4">
            {product.brand ? (
              <Link href={`/marque/${product.brand.slug}`} className="inline-block py-1 font-medium underline decoration-2 underline-offset-4 hover:decoration-primary" title={fmt(t.product.viewBrand, { brand: product.brand.name })}>{product.brand.name}</Link>
            ) : null}
            <h1 className="display mt-1 text-[1.75rem] leading-[1.14]! sm:text-[2.4rem]">{ar ? name : meta.h1 || name}</h1>
            {short ? <p className="mt-3 leading-7 text-muted-foreground sm:text-[17px]">{short}</p> : null}

            {fit || figures.length ? (
              <div className="mt-5 rounded-md bg-pale p-4 sm:p-5">
                <FitLine fit={fit} className="text-[17px]! font-bold leading-6! [&_svg]:size-5" />
                {fit ? <p className="mt-0.5 text-sm text-muted-foreground">{t.fit.note}</p> : null}
                <FactTable facts={figures} label={t.product.mainSpecs} className={cn(fit && "mt-4")} />
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <Price price={product.price} compareAtPrice={product.compareAtPrice} size="lg" />
              {off ? <span dir="ltr" className="price rounded-full bg-fluo px-3 py-1 text-lg font-bold">-{off}%</span> : null}
            </div>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
              {product.stock <= 0 ? (
                <span className="font-medium text-destructive">{t.product.outOfStockLong}</span>
              ) : lowStock ? (
                <span className="font-medium text-destructive">{fmt(t.product.lowStock, { count: product.stock })}</span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-medium text-success-strong"><Check className="size-4.5" strokeWidth={2.5} aria-hidden /> {t.product.inStockReady}</span>
              )}
              <span className="text-muted-foreground">{off && product.compareAtPrice ? fmt(t.product.youSave, { amount: price(product.compareAtPrice - product.price) }) : t.product.priceTtc}</span>
            </p>

            <div className="mt-6">
              <ProductBuyBox
                whatsapp={settings.whatsapp}
                url={publicUrl}
                product={{ productId: product.id, slug: product.slug, name, price: product.price, imageKey: product.images[0]?.key ?? null, maxQuantity: product.stock }}
              />
              <ListButton full product={{ slug: product.slug, name: product.name, category: product.category?.slug ?? null }} name={name} className="mt-2.5 h-12 w-full" />
            </div>

            <ul className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2" aria-label={t.product.keyFacts}>
              {facts.map(({ icon: Icon, label, hint }) => (
                <li key={label} className="flex gap-3">
                  <Icon className="mt-0.5 size-5.5 shrink-0" strokeWidth={1.8} aria-hidden />
                  <span className="text-[15px] leading-5"><span className="block font-medium">{label}</span>{hint ? <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span> : null}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-12 sm:mt-16 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="space-y-12">
            {description ? (
              <section aria-labelledby="desc-title">
                <h2 id="desc-title" className="display mb-5 text-[1.6rem] sm:text-[2rem]">{t.product.description}</h2>
                {description.lang ? <p className="mb-3 text-sm text-muted-foreground">{t.product.frenchOnly}</p> : null}
                <div lang={description.lang} dir={description.lang ? "ltr" : undefined} className="max-w-[70ch]"><ProductDescription text={description.text} /></div>
              </section>
            ) : null}
            {faq.length ? (
              <section aria-labelledby="faq-title">
                <h2 id="faq-title" className="display mb-3 text-[1.6rem] sm:text-[2rem]">{t.product.faq}</h2>
                <div className="max-w-[70ch] divide-y">
                  {faq.map((f, i) => (
                    <details key={f.q} open={i === 0} className="group py-1">
                      <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden /></summary>
                      <p className="whitespace-pre-line pb-4 leading-7 text-muted-foreground">{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
          <div className="space-y-12">
            {specs.length ? (
              <section aria-labelledby="specs-title">
                <h2 id="specs-title" className="display mb-4 text-[1.6rem] sm:text-[2rem]">{t.product.specs}</h2>
                <dl className="overflow-hidden rounded-md text-[15px]" lang={ar ? "fr" : undefined} dir={ar ? "ltr" : undefined}>
                  {specs.map((s, i) => (
                    <div key={`${s.label}-${i}`} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-4 py-3 odd:bg-pale">
                      <dt className="text-muted-foreground">{s.label}</dt>
                      <dd className="font-medium">{s.value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-sm text-muted-foreground">{t.product.ref} <span dir="ltr">{product.sku}</span></p>
              </section>
            ) : null}
            <section aria-labelledby="delivery-title" className="rounded-md bg-pale p-5 sm:p-7">
              <h2 id="delivery-title" className="text-xl font-semibold tracking-[-0.02em]">{t.product.deliveryPayment}</h2>
              <div className="mt-3 space-y-3 leading-7">
                <p>{t.product.deliveryText}{settings.freeShippingThreshold > 0 ? ` ${fmt(t.product.deliveryFreeText, { amount: price(settings.freeShippingThreshold) })}` : ""}</p>
                <p>{t.product.codText}</p>
                <Link href="/livraison-retours" className="inline-block font-medium underline decoration-2 underline-offset-4">{t.footer.shipping}</Link>
              </div>
            </section>
          </div>
        </div>
      </div>

      {related.length ? (
        <section className="container-page py-9 sm:py-14" aria-labelledby="related-title">
          <h2 id="related-title" className="display mb-5 text-[1.7rem] sm:text-[2.2rem]">{t.product.related}</h2>
          <ProductRail products={related} />
        </section>
      ) : null}
      {rest.length ? (
        <section className="bg-pale py-10 sm:py-14" aria-labelledby="finish-title">
          <div className="container-page">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
              <h2 id="finish-title" className="display text-[1.9rem] sm:text-[2.5rem]">{t.list.finishTitle}</h2>
              <Link href="/liste" className="py-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">{t.list.title}</Link>
              <p className="w-full text-muted-foreground">{t.list.finishText}</p>
            </div>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {rest.map((p) => (
                <li key={p.id} className="relative grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-4 border-t border-foreground/20 py-3">
                  <span className="block h-18">{p.images[0] ? <StandingPhoto imageKey={p.images[0].key} className="object-center" /> : null}</span>
                  <span className="min-w-0">
                    <span className="block font-bold leading-5">{t.list.needs[needOf(p)!]}</span>
                    <Link href={`/produit/${p.slug}`} className="line-clamp-2 text-sm leading-5 text-muted-foreground after:absolute after:inset-0 hover:underline">{localName(locale, p)}</Link>
                  </span>
                  <span className="price whitespace-nowrap font-bold">{price(p.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      <RecentlyViewed excludeId={product.id} />
      {/* Room for the sticky purchase bar on phones. */}
      <div className="h-20 lg:hidden" aria-hidden />
    </div>
  );
}
