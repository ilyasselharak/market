import { ChevronDown } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { LanguageSwitch } from "@/components/store/language-switch";
import { telHref, waHref } from "@/components/store/contact-links";
import { Link } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { formatPrice } from "@/lib/money";
import { getNavCategories } from "@/server/queries/catalog";
import { getSettings } from "@/server/queries/settings";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  // Collapsed <details> on phones (short footer); plain open column from md up.
  return (
    <>
      <details className="group border-b border-foreground/15 md:hidden">
        <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
          {title}
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="pb-4">{children}</div>
      </details>
      <div className="hidden md:block">
        <h2 className="mb-3 font-semibold">{title}</h2>
        {children}
      </div>
    </>
  );
}

export async function Footer() {
  const [settings, categories, locale] = await Promise.all([getSettings(), getNavCategories(), getLocale()]);
  const t = await getDictionary(locale);
  const link = "inline-block py-1 underline-offset-4 hover:underline";
  const wa = waHref(settings.whatsapp);
  const tel = telHref(settings.phone);
  const promises = [settings.freeShippingThreshold > 0 ? fmt(t.product.deliveryFreeText, { amount: formatPrice(settings.freeShippingThreshold, locale) }) : t.trust.deliveryTitle, settings.codEnabled ? t.trust.codTitle : null].filter((p): p is string => Boolean(p));
  const social = ([["Facebook", settings.facebookUrl], ["Instagram", settings.instagramUrl], ["TikTok", settings.tiktokUrl]] as const).filter(([, url]) => url);
  return (
    <footer className="bg-lilas text-[15px]">
      <div className="container-page grid gap-x-10 py-10 md:grid-cols-2 md:gap-y-10 md:py-14 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="pb-6 md:pb-0">
          <Logo />
          <p className="mt-4 max-w-xs text-lg font-medium leading-7">{locale === "fr" ? settings.tagline : t.brand.tagline}</p>
          <ul className="mt-3 space-y-1">{promises.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
        <Column title={t.header.categories}>
          <ul>{categories.map((c) => <li key={c.id}><Link href={`/categorie/${c.slug}`} className={link}>{localName(locale, c)}</Link></li>)}</ul>
        </Column>
        <Column title={t.footer.help}>
          <ul>
            {[["/suivi-commande", t.footer.trackOrder], ["/livraison-retours", t.footer.shipping], ["/promotions", t.header.promotions], ["/budget/10000/toute-la-maison", t.budget.short]].map(([href, label]) => <li key={href}><Link href={href} className={link}>{label}</Link></li>)}
          </ul>
        </Column>
        <Column title={t.brand.name}>
          <ul>
            <li><Link href="/a-propos" className={link}>{t.footer.about}</Link></li>
            <li><Link href="/contact" className={link}>{t.footer.contactPage}</Link></li>
            {tel ? <li><a href={tel} className={link} dir="ltr">{settings.phone}</a></li> : null}
            {wa ? <li><a href={wa} target="_blank" rel="noopener noreferrer" className={link}>{t.footer.whatsapp}</a></li> : null}
            {settings.email ? <li><a href={`mailto:${settings.email}`} className={link}>{settings.email}</a></li> : null}
            {settings.address ? <li className="py-1">{settings.address}</li> : null}
            {social.map(([name, url]) => <li key={name}><a href={url!} target="_blank" rel="noopener noreferrer" className={link}>{name}</a></li>)}
            <li><Link href="/conditions-generales" className={link}>{t.footer.terms}</Link></li>
            <li><Link href="/confidentialite" className={link}>{t.footer.privacy}</Link></li>
          </ul>
        </Column>
      </div>
      <div className="container-page"><div className="flex flex-col justify-between gap-2 border-t border-foreground/15 py-5 text-sm sm:flex-row sm:items-center">
        <p>© {new Date().getFullYear()} {settings.storeName}. {t.footer.pricesNote}</p>
        <LanguageSwitch withIcon={false} className="w-fit py-1 underline-offset-4 hover:underline" />
      </div></div>
    </footer>
  );
}
