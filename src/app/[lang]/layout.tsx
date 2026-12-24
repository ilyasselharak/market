import type { Metadata, Viewport } from "next";
import { Fustat, Zain } from "next/font/google";
import { Providers } from "@/components/providers";
import { VercelAnalytics } from "@/components/vercel-analytics";
import { I18nProvider } from "@/i18n/client";
import { dirOf, LANG_TAG, LOCALES } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { keywordList, siteBase, STORE_NAME_AR } from "@/lib/seo";
import { getSeoSettings } from "@/server/queries/seo";
import { getStorefront } from "@/server/queries/storefront";
import { isHex } from "@/lib/storefront";
import "../globals.css";

// Zain for headings, Fustat for text; both draw Latin and Arabic. `subsets` only chooses what is
// preloaded; the Arabic files are fetched by the pages that contain Arabic.
const display = Zain({ variable: "--font-display", weight: ["800", "900"], subsets: ["latin"], display: "swap" });
const body = Fustat({ variable: "--font-body", subsets: ["latin"], display: "swap" });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

// Site-wide defaults, editable in Admin → SEO → Paramètres globaux. Pages override them.
export async function generateMetadata(): Promise<Metadata> {
  const [seo, locale] = await Promise.all([getSeoSettings(), getLocale()]);
  const ar = locale === "ar";
  // Arabic pages use the Arabic defaults (Admin → SEO → Global), falling back to French.
  const keywords = keywordList(ar ? seo.defaultKeywordsAr || seo.defaultKeywords : seo.defaultKeywords);
  return {
    metadataBase: new URL(siteBase(seo)),
    title: { default: (ar && seo.defaultTitleAr) || seo.defaultTitle, template: `%s | ${ar ? STORE_NAME_AR : seo.siteName}` },
    description: (ar && seo.defaultDescriptionAr) || seo.defaultDescription,
    ...(keywords.length ? { keywords } : {}),
    applicationName: seo.siteName,
    formatDetection: { telephone: false },
    openGraph: { siteName: seo.siteName, locale: ar ? "ar_MA" : "fr_MA", type: "website" },
    robots: { index: seo.robotsIndex, follow: seo.robotsFollow },
    verification: {
      ...(seo.googleVerification ? { google: seo.googleVerification } : {}),
      ...(seo.bingVerification ? { other: { "msvalidate.01": seo.bingVerification } } : {}),
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#d8ccf6",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const [t, storefront] = await Promise.all([getDictionary(locale), getStorefront()]);
  // Brand colour overrides from Admin → Vitrine (validated #rrggbb only, so nothing else can be injected).
  const theme = [isHex(storefront.theme?.accent) ? `--brand:${storefront.theme.accent};` : "", isHex(storefront.theme?.ink) ? `--ink-base:${storefront.theme.ink};` : ""].join("");
  return (
    <html lang={LANG_TAG[locale]} dir={dirOf(locale)} className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground flex flex-col">
        {theme ? <style>{`:root{${theme}}`}</style> : null}
        <I18nProvider locale={locale} t={t}>
          <Providers>{children}</Providers>
        </I18nProvider>
        {/* The script only exists on Vercel. */}
        {process.env.VERCEL ? <VercelAnalytics /> : null}
      </body>
    </html>
  );
}
