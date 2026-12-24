import { Logo } from "@/components/shared/logo";
import { SearchBox } from "@/components/store/search-box";
import { CartButton, CartSheet } from "@/components/store/cart-sheet";
import { CategoryRow } from "@/components/store/category-row";
import { MobileMenu } from "@/components/store/mobile-menu";
import { AccountButton } from "@/components/store/account-button";
import { LanguageSwitch } from "@/components/store/language-switch";
import { BudgetLink } from "@/components/budget/budget-link";
import { localName } from "@/i18n/config";
import { getLocale } from "@/i18n/server";
import { getNavCategories } from "@/server/queries/catalog";
import { getSettings } from "@/server/queries/settings";
import { getCategoryCovers } from "@/server/queries/storefront";

/** Logo, a wide search and the shopper's own things; below, all the categories in plain sight. */
export async function Header() {
  const [categories, covers, settings, locale] = await Promise.all([getNavCategories(), getCategoryCovers(), getSettings(), getLocale()]);
  const nav = categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    icon: c.icon,
    label: localName(locale, c),
    cover: covers[c.id] ?? null,
    children: c.children.map((s) => ({ id: s.id, slug: s.slug, label: localName(locale, s) })),
  }));

  return (
    <>
      {/* Only a message written in Admin → Paramètres (French) takes this line. */}
      {locale === "fr" && settings.announcement ? <p className="bg-ink px-4 py-2 text-center text-sm font-medium text-ink-foreground">{settings.announcement}</p> : null}
      <header className="sticky top-0 z-40 bg-background">
        <div className="container-page flex h-16 items-center gap-2 lg:gap-8">
          <MobileMenu categories={nav} phone={settings.phone} />
          <Logo className="shrink-0" compact />
          <SearchBox id="site-search" className="hidden flex-1 md:block" />
          <div className="ms-auto flex items-center gap-0.5">
            <LanguageSwitch withIcon={false} className="me-1 hidden px-2 py-2 text-[15px] hover:underline sm:inline-flex" />
            <span className="max-sm:hidden"><AccountButton /></span>
            <BudgetLink className="mx-1 max-lg:hidden" />
            <CartButton />
          </div>
        </div>
        <CategoryRow categories={nav} />
        <div className="container-page pb-3 md:hidden">
          <SearchBox id="site-search-mobile" />
        </div>
      </header>
      <CartSheet freeShippingThreshold={settings.freeShippingThreshold} whatsapp={settings.whatsapp} />
    </>
  );
}
