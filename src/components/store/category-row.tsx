"use client";

import { usePathname } from "next/navigation";
import { Link, useI18n } from "@/i18n/client";
import { splitLocale } from "@/i18n/config";
import { cn } from "@/lib/utils";

export type NavCategory = { id: string; slug: string; label: string; children: { id: string; slug: string; label: string }[] };

/** Desktop row of categories. The sub-categories drop down on hover and on keyboard focus, without script. */
export function CategoryRow({ categories }: { categories: NavCategory[] }) {
  const { t } = useI18n();
  const path = splitLocale(usePathname()).path;
  const current = (c: NavCategory) => [c.slug, ...c.children.map((s) => s.slug)].some((s) => path === `/categorie/${s}`);
  const tab = "flex h-13 items-center whitespace-nowrap border-b-3 px-0.5 text-[14.5px] font-medium 2xl:text-[15.5px]";
  return (
    <nav aria-label={t.header.categories} className="hidden border-y border-border xl:block">
      <ul className="container-page flex justify-between gap-3">
        {categories.map((c, i) => (
          <li key={c.id} className="group/cat relative">
            <Link href={`/categorie/${c.slug}`} aria-current={current(c) ? "page" : undefined} className={cn(tab, current(c) ? "border-primary" : "border-transparent group-hover/cat:border-lilas")}>{c.label}</Link>
            {c.children.length ? (
              <ul className={cn("invisible absolute top-full z-50 min-w-60 rounded-b-xl bg-white p-2 opacity-0 shadow-lift transition-opacity group-focus-within/cat:visible group-focus-within/cat:opacity-100 group-hover/cat:visible group-hover/cat:opacity-100", i > categories.length - 3 ? "end-0" : "-start-3")}>
                {c.children.map((s) => <li key={s.id}><Link href={`/categorie/${s.slug}`} className="block whitespace-nowrap rounded-lg px-3 py-2.5 text-[15px] hover:bg-pale">{s.label}</Link></li>)}
              </ul>
            ) : null}
          </li>
        ))}
        <li><Link href="/promotions" aria-current={path === "/promotions" ? "page" : undefined} className={cn(tab, "font-semibold text-brand-strong", path === "/promotions" ? "border-primary" : "border-transparent hover:border-fluo")}>{t.header.promotions}</Link></li>
      </ul>
    </nav>
  );
}
