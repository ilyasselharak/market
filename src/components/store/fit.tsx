"use client";

import { Ruler, Users } from "lucide-react";
import type { Fit } from "@convex/lib/fit";
import { useI18n } from "@/i18n/client";
import { fmt, plural } from "@/i18n/fmt";
import { cn } from "@/lib/utils";

export function useFitText() {
  const { t, locale } = useI18n();
  const metres = (n: number) => (locale === "fr" ? String(n).replace(".", ",") : String(n));
  return (f: Fit) =>
    f.kind === "people"
      ? f.min === f.max
        ? plural(locale, f.max, t.fit.one)
        : fmt(t.fit.people, { min: f.min, max: f.max })
      : f.kind === "area"
        ? fmt(t.fit.area, { m2: f.m2 })
        : fmt(t.fit.distance, { min: metres(f.min), max: metres(f.max) });
}

/** "Pour 3 à 4 personnes": the first thing to know before the figures. */
export function FitLine({ fit, className }: { fit: Fit | null; className?: string }) {
  const text = useFitText();
  if (!fit) return null;
  const Icon = fit.kind === "people" ? Users : Ruler;
  return (
    <p className={cn("flex items-start gap-1.5 text-sm leading-5", className)}>
      <Icon className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} aria-hidden /> <span>{text(fit)}</span>
    </p>
  );
}
