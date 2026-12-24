"use client";

import { usePathname } from "next/navigation";
import { Home, LayoutGrid, ListChecks, ShoppingCart, User } from "lucide-react";
import { cartCount, useCart } from "@/hooks/use-cart";
import { listCount, useList, useStoreUi } from "@/hooks/use-saved-products";
import { useMounted } from "@/hooks/use-mounted";
import { Link, useI18n } from "@/i18n/client";
import { splitLocale } from "@/i18n/config";
import { cn } from "@/lib/utils";

function Dot({ active }: { active: boolean }) {
  return <span className={cn("absolute top-0 h-1 w-9 rounded-b-full", active ? "bg-primary" : "bg-transparent")} aria-hidden />;
}

/**
 * Mobile bottom navigation: Home, Categories, My list, Cart, Account. Hidden from lg up, and on
 * product pages where the sticky purchase bar takes its place.
 */
export function BottomNav() {
  const { t } = useI18n();
  const path = splitLocale(usePathname()).path;
  const mounted = useMounted();
  const lines = useCart((s) => s.lines);
  const openCart = useCart((s) => s.open);
  const setMenuOpen = useStoreUi((s) => s.setMenuOpen);
  const listed = useList(listCount);
  const inList = mounted ? listed : 0;
  const count = mounted ? cartCount(lines) : 0;

  const item = "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 whitespace-nowrap text-xs font-medium max-[359px]:text-[10.5px] max-[359px]:tracking-tight";
  const tone = (active: boolean) => (active ? "text-foreground" : "text-muted-foreground");

  return (
    <nav aria-label={t.header.mainMenu} className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden [body:has(.has-sticky-cta)_&]:hidden">
      <ul className="flex h-16 items-stretch">
        <li className="relative flex flex-1 justify-center">
          <Dot active={path === "/"} />
          <Link href="/" className={cn(item, tone(path === "/"))} aria-current={path === "/" ? "page" : undefined}>
            <Home className="size-5.5" aria-hidden /> {t.common.home}
          </Link>
        </li>
        <li className="relative flex flex-1 justify-center">
          <Dot active={path.startsWith("/categorie")} />
          <button type="button" onClick={() => setMenuOpen(true)} className={cn(item, tone(path.startsWith("/categorie")))}>
            <LayoutGrid className="size-5.5" aria-hidden /> {t.header.categories}
          </button>
        </li>
        <li className="relative flex flex-1 justify-center">
          <Dot active={path.startsWith("/liste")} />
          <Link href="/liste" className={cn(item, tone(path.startsWith("/liste")))}>
            <span className="relative">
              <ListChecks className="size-5.5" aria-hidden />
              {inList ? <span className="price absolute -end-2.5 -top-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-fluo px-1 text-[10px] font-bold leading-4.5">{inList}</span> : null}
            </span>
            {t.list.title}
          </Link>
        </li>
        <li className="relative flex flex-1 justify-center">
          <button type="button" onClick={openCart} className={cn(item, "text-muted-foreground")}>
            <span className="relative">
              <ShoppingCart className="size-5.5" aria-hidden />
              {count > 0 ? <span className="price absolute -end-2.5 -top-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4.5 text-primary-foreground">{count}</span> : null}
            </span>
            {t.header.cart}
          </button>
        </li>
        <li className="relative flex flex-1 justify-center">
          <Dot active={path.startsWith("/compte")} />
          <Link href="/compte" className={cn(item, tone(path.startsWith("/compte")))}>
            <User className="size-5.5" aria-hidden /> {t.header.account}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
