import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { STATIC_PAGES, STATIC_PAGES_AR } from "@/lib/content/pages";
import { getDictionary, getLocale } from "@/i18n/server";
import { localizedMetadata } from "@/lib/seo-server";
import { getSettings } from "@/server/queries/settings";
import { getSeoSettings } from "@/server/queries/seo";
import { formatPrice } from "@/lib/money";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(STATIC_PAGES).map((page) => ({ page }));
}

async function contentFor(page: string) {
  const pages = (await getLocale()) === "ar" ? STATIC_PAGES_AR : STATIC_PAGES;
  return page in pages ? pages[page as keyof typeof STATIC_PAGES_AR] : null;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[page]">): Promise<Metadata> {
  const { page } = await params;
  const content = await contentFor(page);
  if (!content) return {};
  return localizedMetadata({ title: content.metaTitle ?? content.title, description: content.description, path: `/${page}`, seo: await getSeoSettings() });
}

export default async function StaticPage({ params }: PageProps<"/[lang]/[page]">) {
  const { page } = await params;
  const content = await contentFor(page);
  if (!content) notFound();
  const [store, t, locale] = await Promise.all([getSettings(), getDictionary(), getLocale()]);
  const settings = page === "contact" ? store : null;
  // Amounts come from Paramètres → Boutique, so the page always matches the cart.
  const fill = (text: string) =>
    text.replace("{shippingFee}", formatPrice(store.shippingFee, locale)).replace("{freeShippingThreshold}", formatPrice(store.freeShippingThreshold, locale));

  return (
    <div className="container-page max-w-3xl space-y-6 py-6 sm:py-10">
      <Breadcrumbs items={[{ name: content.title, path: `/${page}` }]} />
      <h1 className="display text-[2.1rem] sm:text-[3rem]">{content.title}</h1>
      <div className="prose-store space-y-6">
        {content.sections.map((s, i) => (
          <section key={i}>
            {s.heading ? <h2 className="text-xl">{s.heading}</h2> : null}
            {s.body.map((p, j) => <p key={j}>{fill(p)}</p>)}
          </section>
        ))}
      </div>
      {settings ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {settings.phone ? <li><a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 rounded-md bg-pale p-5 font-medium hover:bg-secondary"><Phone className="size-5" aria-hidden /><span dir="ltr">{settings.phone}</span></a></li> : null}
          {settings.whatsapp ? <li><a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-md bg-pale p-5 font-medium hover:bg-secondary"><MessageCircle className="size-5" aria-hidden />{t.footer.whatsapp}</a></li> : null}
          {settings.email ? <li><a href={`mailto:${settings.email}`} className="flex items-center gap-3 rounded-md bg-pale p-5 font-medium hover:bg-secondary"><Mail className="size-5" />{settings.email}</a></li> : null}
          {settings.address ? <li className="flex items-center gap-3 rounded-md bg-pale p-5 font-medium"><MapPin className="size-5" />{settings.address}</li> : null}
        </ul>
      ) : null}
    </div>
  );
}
