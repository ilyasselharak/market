"use client";

import { Link, useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** The mark: a yellow price ticket with its punched hole and two printed lines. Same drawing as /icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-9 shrink-0", className)}>
      <path d="M8 14a6 6 0 0 1 6-6h26l16 16v26a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="var(--fluo)" stroke="var(--ink)" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="42" cy="21" r="4.5" fill="#fff" stroke="var(--ink)" strokeWidth="3.5" />
      <path d="M17 36h22M17 45h14" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, href = "/", compact }: { className?: string; href?: string; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link href={href} className={cn("flex items-center gap-2", className)} aria-label={t.brand.homeLabel}>
      <LogoMark />
      <span dir="ltr" className={cn("display whitespace-nowrap text-[25px] leading-none", compact && "max-[380px]:text-[21px]")}>
        Market<span className="font-semibold [font-stretch:100%]"> Electro</span>
      </span>
    </Link>
  );
}
