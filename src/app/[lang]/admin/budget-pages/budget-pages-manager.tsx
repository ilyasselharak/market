"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ar } from "@/i18n/dictionaries/ar";
import { fr } from "@/i18n/dictionaries/fr";
import { budgetCopy } from "@/lib/budget/copy";
import { budgetPath, isLandingAmount, LANDING_AMOUNTS, ROOM_SLUGS, type RoomSlug } from "@/lib/budget/rooms";
import { resetBudgetPage, saveBudgetPage } from "@/server/actions/budget-pages";

type Page = { id: string; amount: number; room: string; title: string | null; titleAr: string | null; metaDescription: string | null; metaDescriptionAr: string | null; h1: string | null; h1Ar: string | null; intro: string | null; introAr: string | null };
const FIELDS = [
  { key: "title", label: "Titre Google", max: 80, area: false },
  { key: "metaDescription", label: "Description Google", max: 180, area: true },
  { key: "h1", label: "Titre de la page (après le montant)", max: 120, area: false },
  { key: "intro", label: "Introduction", max: 1200, area: true },
] as const;
type Key = (typeof FIELDS)[number]["key"];
type Values = Record<Key | `${Key}Ar`, string>;

const empty = (): Values => ({ title: "", titleAr: "", metaDescription: "", metaDescriptionAr: "", h1: "", h1Ar: "", intro: "", introAr: "" });

export function BudgetPagesManager({ pages }: { pages: Page[] }) {
  const [amount, setAmount] = useState<number>(5000);
  const [room, setRoom] = useState<RoomSlug>("cuisine");
  const current = pages.find((p) => p.amount === amount && p.room === room);
  const [values, setValues] = useState<Values>(() => fill(current));
  const [pending, start] = useTransition();
  const defaults = useMemo(() => ({ fr: budgetCopy(fr, "fr", amount, room), ar: budgetCopy(ar, "ar", amount, room) }), [amount, room]);
  const placeholder = (key: Key, lang: "fr" | "ar") => (key === "h1" ? (lang === "fr" ? fr : ar).budget.roomsIn[room] : defaults[lang][key === "metaDescription" ? "description" : key]);

  const select = (a: number, r: RoomSlug) => {
    setAmount(a);
    setRoom(r);
    setValues(fill(pages.find((p) => p.amount === a && p.room === r)));
  };

  const save = () =>
    start(async () => {
      const res = await saveBudgetPage({ amount, room, ...values });
      if (res.ok) toast.success("Page enregistrée");
      else toast.error(res.error);
    });
  const reset = () =>
    start(async () => {
      const res = await resetBudgetPage(amount, room);
      if (res.ok) {
        setValues(empty());
        toast.success("Textes générés rétablis");
      } else toast.error(res.error);
    });

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6 rounded-lg border p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <Label htmlFor="bp-amount">Montant (DH)</Label>
            <Input id="bp-amount" type="number" min={500} max={200000} step={100} value={amount} onChange={(e) => select(Math.round(Number(e.target.value) / 100) * 100 || 500, room)} className="mt-1 w-36" list="bp-amounts" />
            <datalist id="bp-amounts">{LANDING_AMOUNTS.map((a) => <option key={a} value={a} />)}</datalist>
          </div>
          <div>
            <Label htmlFor="bp-room">Pièce</Label>
            <select id="bp-room" value={room} onChange={(e) => select(amount, e.target.value as RoomSlug)} className="mt-1 block h-9 rounded-md border bg-background px-3 text-sm">
              {ROOM_SLUGS.map((r) => <option key={r} value={r}>{fr.budget.rooms[r]}</option>)}
            </select>
          </div>
          <a href={budgetPath(amount, room)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 text-sm text-primary underline">
            Voir la page <ExternalLink className="size-3.5" />
          </a>
          <span className="text-xs text-muted-foreground">{isLandingAmount(amount) ? "Indexée par Google" : "Non indexée (montant non courant)"}</span>
        </div>

        {FIELDS.map(({ key, label, max, area }) => (
          <div key={key} className="grid gap-4 md:grid-cols-2">
            {(["fr", "ar"] as const).map((lang) => {
              const k = (lang === "fr" ? key : `${key}Ar`) as keyof Values;
              const Field = area ? Textarea : Input;
              return (
                <div key={lang}>
                  <Label htmlFor={`bp-${k}`}>{label} {lang === "ar" ? "(arabe)" : "(français)"}</Label>
                  <Field
                    id={`bp-${k}`}
                    dir={lang === "ar" ? "rtl" : "ltr"}
                    maxLength={max}
                    value={values[k]}
                    placeholder={placeholder(key, lang)}
                    onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [k]: e.target.value }))}
                    className="mt-1"
                    rows={key === "intro" ? 4 : 2}
                  />
                  <p className="mt-1 text-end text-xs text-muted-foreground">{values[k].length}/{max}</p>
                </div>
              );
            })}
          </div>
        ))}

        <div className="flex flex-wrap gap-2">
          <Button onClick={save} disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : null} Enregistrer</Button>
          {current ? <Button variant="outline" onClick={reset} disabled={pending}>Revenir aux textes générés</Button> : null}
        </div>
      </div>

      <aside className="space-y-3">
        <h2 className="text-sm font-semibold">Pages personnalisées ({pages.length})</h2>
        {pages.length === 0 ? <p className="text-sm text-muted-foreground">Aucune : toutes les pages utilisent les textes générés.</p> : null}
        <ul className="space-y-1">
          {[...pages].sort((a, b) => a.amount - b.amount || a.room.localeCompare(b.room)).map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => select(p.amount, p.room as RoomSlug)} className="w-full rounded-md px-2 py-1.5 text-start text-sm hover:bg-muted">
                {p.amount.toLocaleString("fr-FR")} DH, {fr.budget.rooms[p.room as RoomSlug] ?? p.room}
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function fill(p?: Page): Values {
  const v = empty();
  if (!p) return v;
  for (const k of Object.keys(v) as (keyof Values)[]) v[k] = p[k] ?? "";
  return v;
}
