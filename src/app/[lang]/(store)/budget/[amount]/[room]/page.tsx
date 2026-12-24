import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { BudgetForm } from "@/components/budget/budget-form";
import { BudgetResults } from "@/components/budget/budget-results";
import { BudgetTile } from "@/components/budget/budget-tile";
import { JsonLd } from "@/components/shared/json-ld";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { localizePath } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { fmt } from "@/i18n/fmt";
import { budgetPath, isLandingAmount, isRoom, LANDING_AMOUNTS, parseAmount, parsePieces, ROOM_SLUGS, slotsFor, type RoomSlug } from "@/lib/budget/rooms";
import { bestFits } from "@/lib/budget/solver";
import { poolFor } from "@/lib/budget/types";
import { formatPrice } from "@/lib/money";
import { itemListJsonLd } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { budgetCopy, getBudgetPageText, getCategoryNames } from "@/server/queries/budget";
import { getSeoSettings } from "@/server/queries/seo";
import { getBudgetPool } from "@/server/queries/storefront";
import Link from "next/link";

type Props = PageProps<"/[lang]/budget/[amount]/[room]">;

async function resolve({ params, searchParams }: Props) {
  const [{ amount: rawAmount, room }, sp] = await Promise.all([params, searchParams]);
  if (!isRoom(room) || !/^\d{1,6}$/.test(rawAmount)) notFound();
  const amount = parseAmount(rawAmount)!;
  const pieces = room === "toute-la-maison" ? parsePieces(sp.pieces) : [];
  return { amount, room, pieces, canonicalAmount: String(amount) === rawAmount, hasPieces: sp.pieces !== undefined };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { amount, room, hasPieces } = await resolve(props);
  const [t, locale, seo, custom] = await Promise.all([getDictionary(), getLocale(), getSeoSettings(), getBudgetPageText(amount, room)]);
  const copy = budgetCopy(t, locale, amount, room);
  const ar = locale === "ar";
  return localizedMetadata({
    title: (ar ? custom?.titleAr : custom?.title) || copy.title,
    description: (ar ? custom?.metaDescriptionAr : custom?.metaDescription) || copy.description,
    path: `/budget/${amount}/${room}`,
    // Indexed: the common amounts × rooms. Other amounts and custom room sets are for sharing only.
    noIndex: !isLandingAmount(amount) || hasPieces,
    seo,
  });
}

export default async function BudgetPage(props: Props) {
  const { amount, room, pieces, canonicalAmount } = await resolve(props);
  const locale = await getLocale();
  if (!canonicalAmount) permanentRedirect(localizePath(locale, budgetPath(amount, room, pieces)));
  const [t, allPool, names, custom, seo] = await Promise.all([getDictionary(locale), getBudgetPool(), getCategoryNames(locale), getBudgetPageText(amount, room), getSeoSettings()]);
  const ar = locale === "ar";
  const copy = budgetCopy(t, locale, amount, room);
  const slots = slotsFor(room, pieces);
  const pool = poolFor(allPool, slots.map((s) => s.category));
  const best = bestFits(pool, slots, amount * 100, 8);
  const price = (dh: number) => formatPrice(dh * 100, locale);
  const roomTitle = t.budget.rooms[room];

  return (
    <>
      {seo.sdItemList && best.length ? <JsonLd data={itemListJsonLd(best.map((p) => ({ path: localizePath(locale, `/produit/${p.slug}`), name: p.name })), seo)} /> : null}
      <div className="bg-pale">
        <div className="container-page grid gap-6 py-5 sm:py-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
          <div className="min-w-0">
            <Breadcrumbs
              items={[
                ...(room === "toute-la-maison" ? [] : [{ name: roomTitle, path: `/categorie/${room}` }]),
                { name: `${price(amount)} ${room === "toute-la-maison" ? roomTitle : ""}`.trim(), path: `/budget/${amount}/${room}` },
              ]}
            />
            <h1 className="display mt-4 text-[2.4rem] sm:text-[3.6rem]">
              <span dir="ltr" className="ticket-figure me-3 inline-block rounded-md bg-fluo px-3 py-1.5 align-middle text-[0.8em]">{price(amount)}</span>
              <span className="align-middle">{(ar ? custom?.h1Ar : custom?.h1) || t.budget.roomsIn[room]}</span>
            </h1>
            <p className="mt-4 max-w-[62ch] text-[16px] leading-7 sm:text-lg sm:leading-8">{(ar ? custom?.introAr : custom?.intro) || copy.intro}</p>
          </div>
          <details className="group rounded-lg border-2 border-ink/10 bg-background p-4 lg:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
              {t.budget.change}
              <span aria-hidden className="text-2xl leading-none transition-transform group-open:rotate-45">+</span>
            </summary>
            <BudgetForm key={`m-${amount}-${room}`} compact initialAmount={amount} initialRoom={room} initialPieces={pieces.length ? pieces : undefined} className="mt-4" />
          </details>
          <div className="hidden lg:block">
            <h2 className="mb-3 text-[16px] font-semibold">{t.budget.change}</h2>
            <BudgetForm key={`d-${amount}-${room}`} compact initialAmount={amount} initialRoom={room} initialPieces={pieces.length ? pieces : undefined} />
          </div>
        </div>
      </div>

      <div className="container-page space-y-14 py-8 sm:py-12">
        {pool.length === 0 ? (
          <p className="text-lg">{t.budget.combosEmptyNone}</p>
        ) : best.length === 0 ? (
          <EmptyState amount={amount} room={room} min={Math.min(...pool.map((p) => p.price))} />
        ) : (
          <>
            <BudgetResults pool={pool} amount={amount} room={room} pieces={pieces} categoryNames={names} />
            <section aria-labelledby="best-title">
              <h2 id="best-title" className="display text-[1.9rem] sm:text-4xl">{fmt(t.budget.bestTitle, { amount: price(amount) })}</h2>
              <p className="mt-2 max-w-[60ch] text-muted-foreground">{t.budget.bestText}</p>
              <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
                {best.map((p) => (
                  <li key={p.id}><BudgetTile item={p} locale={locale} categoryName={names[p.category]} left={`${t.budget.left} ${formatPrice(amount * 100 - p.price, locale)}`} /></li>
                ))}
              </ul>
            </section>
          </>
        )}

        <nav aria-label={t.budget.otherAmounts} className="grid gap-8 border-t pt-8 md:grid-cols-2">
          <div>
            <h2 className="text-lg font-semibold">{t.budget.otherAmounts}</h2>
            <ul dir="ltr" className="mt-3 flex flex-wrap gap-2">
              {LANDING_AMOUNTS.filter((a) => a !== amount).map((a) => (
                <li key={a}><Link href={localizePath(locale, budgetPath(a, room))} className="price inline-flex h-10 items-center rounded-md border-2 border-ink/15 px-3 font-semibold tabular-nums hover:border-ink">{price(a)}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-semibold">{t.budget.otherRooms}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {ROOM_SLUGS.filter((r) => r !== room).map((r) => (
                <li key={r}><Link href={localizePath(locale, budgetPath(amount, r))} className="inline-flex h-10 items-center rounded-full border-2 border-ink/15 px-4 hover:border-ink">{t.budget.rooms[r]}</Link></li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
    </>
  );
}

async function EmptyState({ amount, room, min }: { amount: number; room: RoomSlug; min: number }) {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const next = LANDING_AMOUNTS.find((a) => a * 100 >= min) ?? Math.ceil(min / 100000) * 1000;
  return (
    <div className="max-w-xl">
      <p className="text-lg">{fmt(t.budget.combosEmpty, { amount: formatPrice(amount * 100, locale), min: formatPrice(min, locale) })}</p>
      <Link href={localizePath(locale, budgetPath(next, room))} className="mt-4 inline-flex h-12 items-center rounded-md bg-brand px-6 font-semibold text-primary-foreground hover:bg-brand-strong">
        {fmt(t.budget.tryAmount, { amount: formatPrice(next * 100, locale) })}
      </Link>
    </div>
  );
}
