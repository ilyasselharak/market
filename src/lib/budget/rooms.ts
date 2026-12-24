import type { Slot } from "./solver";

/**
 * Rooms of the budget search and the categories ("slots") each one fills, with their importance.
 * Category slugs are those of src/data/categories.ts. Weights only steer the solver; they are not shown.
 */
export const ROOM_SLUGS = ["cuisine", "linge", "salon-tv", "climatisation-chauffage", "petit-electromenager", "toute-la-maison"] as const;
export type RoomSlug = (typeof ROOM_SLUGS)[number];
export const PIECE_SLUGS = ROOM_SLUGS.filter((r) => r !== "toute-la-maison") as Exclude<RoomSlug, "toute-la-maison">[];
export type PieceSlug = (typeof PIECE_SLUGS)[number];

export const isRoom = (s: string | undefined | null): s is RoomSlug => (ROOM_SLUGS as readonly string[]).includes(s ?? "");

export const ROOM_SLOTS: Record<PieceSlug, Slot[]> = {
  cuisine: [
    { category: "refrigerateurs", weight: 10 },
    { category: "plaques-de-cuisson", weight: 6 },
    { category: "fours", weight: 5 },
    { category: "lave-vaisselle", weight: 4 },
    { category: "micro-ondes", weight: 3 },
    { category: "congelateurs", weight: 3 },
  ],
  linge: [
    { category: "machines-a-laver", weight: 10 },
    { category: "aspirateurs", weight: 4 },
    { category: "fers-a-repasser", weight: 2 },
  ],
  "salon-tv": [
    { category: "televiseurs", weight: 10 },
    { category: "ventilateurs", weight: 3 },
    { category: "chauffages", weight: 3 },
  ],
  "climatisation-chauffage": [
    { category: "climatiseurs", weight: 10 },
    { category: "chauffe-eau", weight: 7 },
    { category: "chauffages", weight: 4 },
    { category: "ventilateurs", weight: 3 },
  ],
  "petit-electromenager": [
    { category: "blenders-mixeurs", weight: 6 },
    { category: "petrins-robots", weight: 5 },
    { category: "friteuses-sans-huile", weight: 5 },
    { category: "cafe-jus", weight: 4 },
    { category: "paninis-grills", weight: 3 },
    { category: "moulins", weight: 3 },
    { category: "cocottes-poeles", weight: 2 },
  ],
};

/** "Toute la maison": the main slots of each chosen room (the first ones, by weight). */
const HOUSE_TOP: Record<PieceSlug, number> = { cuisine: 3, linge: 1, "salon-tv": 1, "climatisation-chauffage": 2, "petit-electromenager": 1 };
/** Rooms of "Toute la maison" when the shopper did not choose. */
export const DEFAULT_HOUSE: PieceSlug[] = ["cuisine", "linge", "salon-tv", "climatisation-chauffage"];

/** Room weights in the house: the kitchen and the laundry before the comfort. */
const HOUSE_FACTOR: Record<PieceSlug, number> = { cuisine: 1, linge: 0.9, "salon-tv": 0.7, "climatisation-chauffage": 0.6, "petit-electromenager": 0.4 };

export function slotsFor(room: RoomSlug, pieces: PieceSlug[] = DEFAULT_HOUSE): Slot[] {
  if (room !== "toute-la-maison") return ROOM_SLOTS[room];
  const chosen = pieces.length ? pieces : DEFAULT_HOUSE;
  const out = new Map<string, Slot>();
  for (const p of PIECE_SLUGS.filter((x) => chosen.includes(x))) {
    for (const s of [...ROOM_SLOTS[p]].sort((a, b) => b.weight - a.weight).slice(0, HOUSE_TOP[p])) {
      const w = Math.round(s.weight * HOUSE_FACTOR[p] * 10) / 10;
      if (!out.has(s.category) || out.get(s.category)!.weight < w) out.set(s.category, { category: s.category, weight: w });
    }
  }
  return [...out.values()];
}

/** The room a category belongs to (for "Ce qui va avec" on a product page). */
export function roomOfCategory(category: string): PieceSlug | null {
  return PIECE_SLUGS.find((r) => ROOM_SLOTS[r].some((s) => s.category === category)) ?? null;
}

export function parsePieces(v: string | string[] | undefined): PieceSlug[] {
  const raw = (Array.isArray(v) ? v.join(",") : (v ?? "")).split(",");
  return PIECE_SLUGS.filter((p) => raw.includes(p));
}

// ── Amounts ────────────────────────────────────────────────

export const AMOUNT = { min: 500, max: 100_000, step: 100, sliderMax: 40_000 } as const;
/** Quick picks of the home page. */
export const QUICK_AMOUNTS = [2000, 5000, 10000, 20000] as const;
/** Amounts with an indexable landing page for every room (sitemap, static generation). */
export const LANDING_AMOUNTS = [2000, 3000, 5000, 7000, 10000, 15000, 20000, 30000] as const;

export const isLandingAmount = (n: number) => (LANDING_AMOUNTS as readonly number[]).includes(n);

/** Typed or slid amount → a valid amount in dirhams (rounded to 100 DH), or null when unreadable. */
export function parseAmount(v: string | number | undefined | null): number | null {
  if (v === undefined || v === null) return null;
  const text = String(v)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s\u00a0\u202f]|dhs?|mad|درهم/gi, "")
    .replace(/[.,](?=\d{3}(?!\d))/g, "")
    .replace(",", ".");
  const n = typeof v === "number" ? v : Number(text);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(AMOUNT.max, Math.max(AMOUNT.min, Math.round(n / AMOUNT.step) * AMOUNT.step));
}

export const budgetPath = (amount: number, room: RoomSlug, pieces?: PieceSlug[]) =>
  `/budget/${amount}/${room}${room === "toute-la-maison" && pieces?.length && pieces.join(",") !== DEFAULT_HOUSE.join(",") ? `?pieces=${pieces.join(",")}` : ""}`;

/** A sensible budget to show next to a product: the first landing amount that leaves room for more. */
export function budgetAround(priceCentimes: number): number {
  const dh = priceCentimes / 100;
  return LANDING_AMOUNTS.find((a) => a >= dh * 1.6) ?? LANDING_AMOUNTS[LANDING_AMOUNTS.length - 1];
}
