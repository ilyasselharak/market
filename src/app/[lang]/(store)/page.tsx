import { CategoryIcon } from "@/components/shared/category-icon";
import { StandingPhoto } from "@/components/shared/standing-photo";
import { StoreImage } from "@/components/shared/store-image";
import { KitGrid } from "@/components/store/kit-grid";
import { ListBuilder } from "@/components/store/list-builder";
import { ProductCard, ProductRail } from "@/components/store/product-card";
import { telHref, waHref } from "@/components/store/contact-links";
import { Price } from "@/components/store/price";
import { WhatsAppIcon } from "@/components/store/whatsapp-button";
import { Link } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { getActiveBrands, getHomeCollections, getNavCategories } from "@/server/queries/catalog";
import { getBrandRanking, getCategoryCovers, getListItems, getStorefront, type Storefront } from "@/server/queries/storefront";
import { getSettings } from "@/server/queries/settings";
import { getSeoSettings } from "@/server/queries/seo";
import { formatPrice } from "@/lib/money";
import { keywordList } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { imageUrl } from "@/lib/images";
import { isLive, resolveSections, type HomeSectionKey } from "@/lib/storefront";
import { cn } from "@/lib/utils";

export const revalidate = 600;

export async function generateMetadata() {
  const [seo, locale] = await Promise.all([getSeoSettings(), getLocale()]);
  const t = await getDictionary(locale);
  const ogKey = seo.homeOgImageKey || seo.ogImageKey;
  // Homepage SEO is edited in Admin → SEO → Page d'accueil (French and Arabic); empty = built-in text.
  const ar = locale === "ar";
  const pick = (fr: string, arValue: string) => (ar ? arValue : fr);
  return localizedMetadata({
    title: pick(seo.homeTitle || seo.defaultTitle, seo.homeTitleAr || seo.defaultTitleAr || t.brand.name),
    absoluteTitle: true,
    description: pick(seo.homeDescription || seo.defaultDescription, seo.homeDescriptionAr || seo.defaultDescriptionAr || t.home.metaDescription),
    path: "/",
    keywords: ar ? keywordList(seo.homeKeywordsAr, seo.defaultKeywordsAr) : keywordList(seo.homeKeywords, seo.defaultKeywords),
    image: ogKey ? imageUrl(ogKey, 1200) : undefined,
    ogTitle: pick(seo.homeOgTitle || seo.ogTitle, seo.homeOgTitleAr || seo.ogTitleAr),
    ogDescription: pick(seo.homeOgDescription || seo.ogDescription, seo.homeOgDescriptionAr || seo.ogDescriptionAr),
    seo,
  });
}

/** Internal path or absolute URL from an admin banner. */
function BannerLink({ href, className, children, label }: { href: string; className?: string; children: React.ReactNode; label?: string }) {
  if (/^https?:/.test(href)) {
    return <a href={href} className={className} aria-label={label}>{children}</a>;
  }
  return <Link href={href.startsWith("/") ? href : `/${href}`} className={className} aria-label={label}>{children}</Link>;
}

function Section({ title, text, href, linkLabel, children, id }: { title: string; text?: string | null; href?: string; linkLabel?: string; children: React.ReactNode; id: string }) {
  return (
    <section className="container-page py-9 sm:py-14" aria-labelledby={id}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-1 sm:mb-7">
        <h2 id={id} className="display text-[1.9rem] sm:text-[2.75rem]">{title}</h2>
        {href && linkLabel ? <Link href={href} className="py-1 text-[15px] font-medium underline decoration-2 underline-offset-4 hover:decoration-primary">{linkLabel}</Link> : null}
        {text ? <p className="w-full max-w-2xl leading-7 text-muted-foreground">{text}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Takes over the list when an admin publishes a hero banner with a photo. */
function BannerHero({ banner, ar, h1, fallbackCta }: { banner: Storefront["banners"][number]; ar: boolean; h1: string; fallbackCta: string }) {
  const title = (ar && banner.titleAr) || banner.title;
  const subtitle = (ar && banner.subtitleAr) || banner.subtitle;
  return (
    <section className="bg-lilas">
      <div className="container-page grid grid-cols-[minmax(0,1fr)] items-center gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12 lg:py-12">
        <div>
          <h1 className="text-[15px] font-medium sm:text-lg">{h1}</h1>
          <p className="display mt-3 text-[clamp(2.1rem,5vw,4rem)]">{title}</p>
          {subtitle ? <p className="mt-4 max-w-lg text-lg leading-8">{subtitle}</p> : null}
          <BannerLink href={banner.href} className="mt-6 inline-flex h-13 items-center rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-brand-strong">{(ar && banner.ctaLabelAr) || banner.ctaLabel || fallbackCta}</BannerLink>
        </div>
        <BannerLink href={banner.href} className="relative block aspect-[16/10] overflow-hidden rounded-md bg-white" label={title}>
          <StoreImage imageKey={banner.imageKey} alt={title} fill priority sizes="(min-width: 1024px) 700px, 100vw" className="object-cover" />
        </BannerLink>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [collections, categories, covers, brands, ranking, items, storefront, settings, seo, locale] = await Promise.all([
    getHomeCollections(),
    getNavCategories(),
    getCategoryCovers(),
    getActiveBrands(),
    getBrandRanking(),
    getListItems(),
    getStorefront(),
    getSettings(),
    getSeoSettings(),
    getLocale(),
  ]);
  const t = await getDictionary(locale);
  const ar = locale === "ar";
  const banners = storefront.banners.filter((b) => isLive(b));
  const heroBanner = banners.find((b) => b.placement === "hero" && b.imageKey) ?? null;
  const promos = banners.filter((b) => b.placement === "promo");
  const liveCollections = storefront.collections.filter((c) => isLive(c) && c.products.length);

  // H1 editable per language in Admin → SEO (homeH1 / homeH1Ar).
  const h1 = (ar ? seo.homeH1Ar : seo.homeH1) || t.home.heroTitle;
  const seoText = ar ? seo.homeSeoTextAr : seo.homeSeoText;
  const seoParagraphs = seoText ? seoText.split(/\n{2,}/) : [t.home.seoText1, t.home.seoText2];
  const logos = new Map(brands.map((b) => [b.slug, b.logoKey]));
  const topBrands = ranking.slice(0, 16);
  const wa = waHref(settings.whatsapp, t.home.whatsappGreeting);
  const tel = telHref(settings.phone);
  const price = (c: number) => formatPrice(c, locale);
  const hasHero = Boolean(heroBanner || items.length);

  const render: Record<HomeSectionKey, () => React.ReactNode> = {
    hero: () =>
      heroBanner ? (
        <BannerHero key="hero" banner={heroBanner} ar={ar} h1={h1} fallbackCta={t.home.heroShop} />
      ) : items.length ? (
        <section key="hero" className="bg-lilas pb-10 pt-6 sm:pb-16 sm:pt-10">
          <div className="container-page">
            <ListBuilder items={items}>
              <h1 className="display text-[clamp(2.5rem,6.2vw,5rem)]">{h1}</h1>
              <p className="mt-4 max-w-[34rem] text-[17px] leading-7 sm:mt-6 sm:text-xl sm:leading-8">{t.home.heroText}</p>
            </ListBuilder>
          </div>
        </section>
      ) : null,

    categories: () =>
      categories.length ? (
        <Section key="categories" id="home-categories" title={t.home.popularCategories} href="/recherche" linkLabel={t.header.allProducts}>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {categories.map((c, i) => {
              const cover = covers[c.id];
              const wide = i === 0;
              return (
                <li key={c.id} className={cn("group relative flex min-h-44 flex-col justify-between rounded-md bg-pale p-3.5 transition-colors hover:bg-lilas sm:min-h-56 sm:p-5", wide && "col-span-2 flex-row! items-stretch gap-3 sm:col-span-1 sm:flex-col! lg:col-span-2 lg:flex-row!")}>
                  <div className="min-w-0">
                    <h3 className="text-lg font-extrabold leading-6 sm:text-[1.4rem] sm:leading-7"><Link href={`/categorie/${c.slug}`} className="after:absolute after:inset-0">{localName(locale, c)}</Link></h3>
                    <p className="price mt-0.5 text-sm leading-5 text-muted-foreground">{c.minPrice != null ? fmt(t.home.fromPrice, { amount: price(c.minPrice) }) : plural(locale, c._count.products, t.home.categoryCount)}</p>
                  </div>
                  <span className={cn("block h-22 sm:h-28", wide && "h-36! w-1/2 sm:h-28! sm:w-auto lg:h-46! lg:w-1/2")}>{cover ? <StandingPhoto imageKey={cover.key} className={cn("object-right-bottom rtl:object-left-bottom")} /> : <CategoryIcon name={c.icon} className="size-10" />}</span>
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null,

    kits: () =>
      items.length ? (
        <Section key="kits" id="home-kits" title={t.home.kitsTitle} text={t.home.kitsText}><KitGrid items={items} locale={locale} t={t} /></Section>
      ) : null,

    promos: () =>
      promos.length ? (
        <section key="promos" className="container-page py-4 sm:py-6">
          <ul className={cn("grid gap-3 sm:gap-4", promos.length > 1 && "md:grid-cols-2", promos.length > 2 && "xl:grid-cols-3")}>
            {promos.slice(0, 3).map((b) => {
              const subtitle = (ar && b.subtitleAr) || b.subtitle;
              const cta = (ar && b.ctaLabelAr) || b.ctaLabel;
              return (
                <li key={b.id}>
                  <BannerLink href={b.href} className="group grid h-full grid-cols-[minmax(0,1fr)_42%] overflow-hidden rounded-md bg-lilas">
                    <span className="flex flex-col justify-center gap-2 p-5 sm:p-6">
                      <span className="text-xl font-semibold leading-tight tracking-[-0.02em]">{(ar && b.titleAr) || b.title}</span>
                      {subtitle ? <span className="text-sm leading-6">{subtitle}</span> : null}
                      {cta ? <span className="mt-1 text-sm font-semibold underline decoration-2 underline-offset-4">{cta}</span> : null}
                    </span>
                    <span className="relative min-h-36 bg-white">{b.imageKey ? <StoreImage imageKey={b.imageKey} alt="" fill sizes="(min-width: 768px) 260px, 42vw" className="object-cover" /> : null}</span>
                  </BannerLink>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null,

    deals: () =>
      collections.deals.length ? (
        <section key="deals" className="bg-fluo py-10 sm:py-16" aria-labelledby="home-deals">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
              <h2 id="home-deals" className="display text-[2rem] sm:text-[3rem]">{t.home.dealsTitle}</h2>
              <Link href="/promotions" className="py-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">{t.home.dealsLink}</Link>
              <p className="w-full">{t.home.dealsText}</p>
            </div>
            <ul className="-mx-4 mt-6 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:mt-8 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
              {collections.deals.slice(0, 6).map((p) => (
                <li key={p.id} className="group relative flex w-[44%] shrink-0 snap-start flex-col rounded-md bg-white p-3.5 sm:w-auto">
                  <span className="block h-28 sm:h-32">{p.images[0] ? <StandingPhoto imageKey={p.images[0].key} className="object-center" /> : null}</span>
                  <Link href={`/produit/${p.slug}`} className="mt-3 line-clamp-3 text-sm font-medium leading-[1.15rem] after:absolute after:inset-0 group-hover:underline">{localName(locale, p)}</Link>
                  <Price price={p.price} compareAtPrice={p.compareAtPrice} size="md" className="mt-auto pt-2" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null,

    bestSellers: () =>
      collections.bestSellers.length ? (
        <Section key="bestSellers" id="home-best" title={t.home.bestTitle} href="/recherche?tri=meilleures-ventes" linkLabel={t.common.seeAll}><ProductRail products={collections.bestSellers} /></Section>
      ) : null,

    newArrivals: () =>
      collections.newest.length ? (
        <Section key="newArrivals" id="home-new" title={t.home.newTitle} href="/recherche?tri=nouveautes" linkLabel={t.common.seeAll}><ProductRail products={collections.newest} /></Section>
      ) : null,

    featured: () =>
      collections.featured.length ? (
        <Section key="featured" id="home-featured" title={t.home.featuredTitle}>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {collections.featured.slice(0, 4).map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
          </ul>
        </Section>
      ) : null,

    collections: () =>
      liveCollections.length ? (
        <div key="collections">
          {liveCollections.map((c) => (
            <Section key={c.id} id={`col-${c.id}`} title={(ar && c.titleAr) || c.title || t.home.collectionsFallback} text={ar ? c.descriptionAr : c.description}><ProductRail products={c.products} /></Section>
          ))}
        </div>
      ) : null,

    brands: () =>
      topBrands.length ? (
        <Section key="brands" id="home-brands" title={t.home.brandsTitle}>
          <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-4 lg:gap-x-10">
            {topBrands.map((b) => {
              const logo = logos.get(b.slug);
              return (
                <li key={b.id}>
                  <Link href={`/marque/${b.slug}`} className="flex min-h-13 items-center justify-between gap-3 border-b border-border py-2 font-heading text-lg font-semibold hover:border-ink sm:text-xl">
                    {logo ? <span className="relative block h-8 w-24"><StoreImage imageKey={logo} alt={b.name} fill sizes="100px" className="object-contain object-left" /></span> : b.name}
                    <span className="price font-sans text-sm font-normal text-muted-foreground">{b.count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {ranking.length > topBrands.length ? (
            <details className="mt-4">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center font-medium underline decoration-2 underline-offset-4 [&::-webkit-details-marker]:hidden">{fmt(t.home.brandsMore, { count: ranking.length })}</summary>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                {ranking.slice(topBrands.length).map((b) => <li key={b.id}><Link href={`/marque/${b.slug}`} className="inline-block py-1 text-muted-foreground hover:text-foreground hover:underline">{b.name}</Link></li>)}
              </ul>
            </details>
          ) : null}
        </Section>
      ) : null,

    service: () => (
      <section key="service" className="mt-4 bg-ink py-10 text-ink-foreground sm:py-16" aria-labelledby="home-service">
        <div className="container-page">
          <h2 id="home-service" className="display text-[1.9rem] sm:text-[2.75rem]">{t.home.serviceTitle}</h2>
          {/* A real sequence, hence the numbers. */}
          <ol className="mt-6 grid gap-7 md:grid-cols-3 md:gap-10">
            {[[t.home.steps.orderTitle, t.home.steps.orderText], [t.home.steps.callTitle, t.home.steps.callText], [t.home.steps.payTitle, t.home.steps.payText]].map(([title, text], i) => (
              <li key={title} className="border-t-2 border-current pt-4">
                <h3 className="text-xl font-semibold"><span className="price me-2 text-fluo" aria-hidden>{i + 1}</span>{title}</h3>
                <p className="mt-1.5 max-w-sm leading-7 opacity-85">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 font-medium">
            {wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-success-strong px-5 font-semibold text-white"><WhatsAppIcon className="size-5" /> {t.home.whatsappCta}</a> : null}
            {tel ? <a href={tel} className="inline-flex h-12 items-center underline decoration-2 underline-offset-4">{t.home.serviceCall} <span dir="ltr" className="ms-1.5">{settings.phone}</span></a> : null}
            <Link href="/suivi-commande" className="inline-flex h-12 items-center underline decoration-2 underline-offset-4">{t.home.serviceTrack}</Link>
          </div>
        </div>
      </section>
    ),

    seo: () => (
      <section key="seo" className="container-page py-9 sm:py-14">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-12">
          <h2 className="text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{(ar ? seo.homeSeoHeadingAr : seo.homeSeoHeading) || t.home.seoTitle}</h2>
          <div className="prose-store max-w-[70ch]">
            {seoParagraphs.map((para, i) => <p key={i} className="whitespace-pre-line">{para}</p>)}
          </div>
        </div>
      </section>
    ),
  };

  const sections = resolveSections(storefront.sections);
  // The hero carries the page's only <h1>: without it, keep the heading for search engines and screen readers.
  const heroShown = hasHero && sections.some((s) => s.key === "hero" && s.visible);
  return (
    <>
      {heroShown ? null : <h1 className="sr-only">{h1}</h1>}
      {sections.filter((s) => s.visible).map((s) => render[s.key]())}
    </>
  );
}
