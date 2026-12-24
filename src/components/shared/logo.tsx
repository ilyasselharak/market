"use client";

import { Link, useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** The mark: a line of the list, ticked. Same drawing as /icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-9 shrink-0", className)}>
      <rect width="64" height="64" rx="14" fill="var(--brand)"/>
      <rect x="13" y="17" width="34" height="34" rx="5" fill="none" stroke="var(--lilas)" strokeWidth="5"/>
      <path d="M21 31l10 10 22-29" fill="none" stroke="var(--fluo)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

export function Logo({ className, href = "/", compact }: { className?: string; href?: string; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", className)} aria-label={t.brand.homeLabel}>
      <LogoMark />
      <span className={cn("whitespace-nowrap font-heading text-[26px] font-black leading-none tracking-[-0.03em]", compact && "max-[380px]:text-[22px]")}>{t.brand.name}</span>
    </Link>
  );
}
