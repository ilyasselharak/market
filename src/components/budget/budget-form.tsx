"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ROOM_ICONS } from "@/components/shared/category-icon";
import { useI18n, useLocalePath } from "@/i18n/client";
import { useBudgetMemory } from "@/hooks/use-saved-products";
import { AMOUNT, budgetPath, DEFAULT_HOUSE, parseAmount, PIECE_SLUGS, QUICK_AMOUNTS, ROOM_SLUGS, type PieceSlug, type RoomSlug } from "@/lib/budget/rooms";
import { cn } from "@/lib/utils";

const group = new Intl.NumberFormat("fr-FR");
const show = (n: number | null) => (n === null ? "" : group.format(n).replace(/\u202f|\u00a0/g, " "));

/**
 * The budget input: a yellow price ticket with the typed amount, a slider under it, quick picks,
 * then the room. Submitting opens /budget/<amount>/<room> (a real, shareable page).
 */
export function BudgetForm({
  initialAmount = 5000,
  initialRoom = "cuisine",
  initialPieces = DEFAULT_HOUSE,
  compact,
  className,
}: {
  initialAmount?: number;
  initialRoom?: RoomSlug;
  initialPieces?: PieceSlug[];
  compact?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const lp = useLocalePath();
  const router = useRouter();
  const remember = useBudgetMemory((s) => s.remember);
  const id = useId();
  const [text, setText] = useState(show(initialAmount));
  const [room, setRoom] = useState<RoomSlug>(initialRoom);
  const [pieces, setPieces] = useState<PieceSlug[]>(initialPieces);
  const [pending, setPending] = useState(false);
  const amount = parseAmount(text);
  const slider = Math.min(AMOUNT.sliderMax, amount ?? AMOUNT.min);
  const at = `${((slider - AMOUNT.min) / (AMOUNT.sliderMax - AMOUNT.min)) * 100}%`;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = amount ?? initialAmount;
    setText(show(value));
    remember(value, room);
    setPending(true);
    router.push(lp(budgetPath(value, room, room === "toute-la-maison" ? pieces : undefined)));
  };

  return (
    <form onSubmit={submit} className={cn("space-y-5", className)} aria-label={t.home.amountLabel}>
      <div className={cn("ticket px-5 pb-4 pt-4", compact ? "sm:px-6" : "sm:px-7 sm:pb-6 sm:pt-6")}>
        <label htmlFor={`${id}-amount`} className="block text-[15px] font-medium">
          {t.budget.have}
          <span className="sr-only"> — {t.home.amountLabel}</span>
        </label>
        <div dir="ltr" className="mt-1 flex items-baseline gap-2">
          <input
            id={`${id}-amount`}
            inputMode="numeric"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value.replace(/[^\d\s٠-٩.,]/g, "").slice(0, 9))}
            onBlur={() => amount && setText(show(amount))}
            className={cn("ticket-figure w-full min-w-0 bg-transparent outline-none placeholder:text-ink/30 focus-visible:underline decoration-[3px] underline-offset-[6px]", compact ? "text-[2.6rem] sm:text-5xl" : "text-[3.4rem] sm:text-7xl")}
            placeholder="5 000"
            aria-describedby={`${id}-hint`}
          />
          <span className={cn("ticket-figure shrink-0", compact ? "text-2xl" : "text-3xl sm:text-4xl")}>DH</span>
        </div>
        <input
          type="range"
          min={AMOUNT.min}
          max={AMOUNT.sliderMax}
          step={500}
          value={slider}
          onChange={(e) => setText(show(Number(e.target.value)))}
          className="budget-range mt-2"
          style={{ "--at": at } as React.CSSProperties}
          aria-label={t.home.amountLabel}
          aria-valuetext={`${show(slider)} DH`}
        />
        <p id={`${id}-hint`} className="sr-only">{t.home.steps.amountText}</p>
      </div>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium text-muted-foreground">{t.home.quickLabel}</legend>
        <div dir="ltr" className="grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((q) => {
            const on = amount === q;
            return (
              <button
                key={q}
                type="button"
                aria-pressed={on}
                onClick={() => setText(show(q))}
                className={cn("price h-11 rounded-md border-2 text-[15px] font-semibold tabular-nums transition-colors", on ? "border-ink bg-ink text-ink-foreground" : "border-ink/15 bg-background hover:border-ink")}
              >
                {show(q)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium text-muted-foreground">{t.home.roomLabel}</legend>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
          {ROOM_SLUGS.map((r) => {
            const Icon = ROOM_ICONS[r];
            const on = room === r;
            return (
              <button
                key={r}
                type="button"
                aria-pressed={on}
                onClick={() => setRoom(r)}
                className={cn("flex h-11 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-[15px] font-medium transition-colors", on ? "border-brand bg-brand text-primary-foreground" : "border-ink/15 bg-background hover:border-ink")}
              >
                <Icon className="size-[18px]" aria-hidden />
                {t.budget.rooms[r]}
              </button>
            );
          })}
        </div>
      </fieldset>

      {room === "toute-la-maison" ? (
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-medium text-muted-foreground">{t.budget.piecesLabel}</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {PIECE_SLUGS.map((p) => (
              <label key={p} className="flex min-h-11 items-center gap-2 text-[15px]">
                <input
                  type="checkbox"
                  className="size-5 accent-[var(--brand)]"
                  checked={pieces.includes(p)}
                  onChange={(e) => setPieces((cur) => (e.target.checked ? [...cur, p] : cur.filter((x) => x !== p)))}
                />
                {t.budget.rooms[p]}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="flex h-14 w-full items-center justify-center rounded-md bg-brand px-6 text-[17px] font-semibold text-primary-foreground transition-colors hover:bg-brand-strong disabled:opacity-70"
      >
        {t.home.submit}
      </button>
    </form>
  );
}
