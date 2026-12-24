import type { Fit } from "@convex/lib/fit";

/**
 * "La liste": from a budget and a household to one real product per need.
 * Pure functions, shared by the server (first render) and the browser.
 */

/** In the order a home is equipped: when money runs out, the last needs wait. */
export const NEEDS = ["frigo", "feux", "lavage", "eau", "cocotte", "tv", "four", "aspirateur", "clim", "congelateur", "blender", "petrin", "microondes", "vaisselle", "friteuse", "cafe", "fer", "chauffage"] as const;
export type Need = (typeof NEEDS)[number];

const RULES: Record<Need, { category: string; only?: RegExp; not?: RegExp; weight: number }> = {
  frigo: { category: "refrigerateurs", not: /mini bar/i, weight: 18 },
  feux: { category: "plaques-de-cuisson", not: /1 feu\b/i, weight: 5 },
  lavage: { category: "machines-a-laver", weight: 15 },
  eau: { category: "chauffe-eau", weight: 9 },
  cocotte: { category: "cocottes-poeles", only: /cocotte/i, weight: 3 },
  tv: { category: "televiseurs", weight: 15 },
  four: { category: "fours", weight: 9 },
  aspirateur: { category: "menage", only: /aspirateur/i, weight: 5 },
  clim: { category: "climatiseurs", weight: 24 },
  congelateur: { category: "congelateurs", weight: 12 },
  blender: { category: "blenders-mixeurs", only: /^blender/i, weight: 3 },
  petrin: { category: "petrins-machines-a-pates", only: /p[ée]trin/i, weight: 6 },
  microondes: { category: "micro-ondes", weight: 6 },
  vaisselle: { category: "lave-vaisselle", weight: 15 },
  friteuse: { category: "friteuses-sans-huile", weight: 6 },
  cafe: { category: "cafe-boissons", only: /caf[ée]/i, weight: 5 },
  fer: { category: "menage", only: /fer à repasser/i, weight: 2 },
  chauffage: { category: "chauffages", weight: 3 },
};

export function needOf(p: { name: string; category: string | null }): Need | null {
  return NEEDS.find((n) => RULES[n].category === p.category && (!RULES[n].only || RULES[n].only.test(p.name)) && !RULES[n].not?.test(p.name)) ?? null;
}

export type ListItem = { id: string; slug: string; name: string; nameAr: string | null; price: number; stock: number; image: string | null; need: Need | null; fit: Fit | null };

export const BUDGET = { min: 3000, max: 40000, step: 500 } as const;
/** Values of the household buttons; the last one means "five or more". */
export const HOUSEHOLDS = [1, 2, 4, 6] as const;

export const clampBudget = (n: number) => Math.min(BUDGET.max, Math.max(BUDGET.min, Math.round(n / BUDGET.step) * BUDGET.step));

/** Whether a size suits the household. A product without figures is neither excluded nor favoured. */
export function suits(fit: Fit | null, people: number) {
  if (!fit) return true;
  if (fit.kind === "people") return people >= fit.min && people <= fit.max;
  if (fit.kind === "area") return people <= 2 ? fit.m2 <= 20 : people <= 4 ? fit.m2 >= 20 && fit.m2 <= 30 : fit.m2 >= 30;
  return people <= 2 ? fit.max <= 2.8 : fit.max >= 2.6;
}

/** Everything that answers a need, what suits the household first, then by price. */
export function optionsFor(items: ListItem[], need: Need, people: number) {
  return items
    .filter((i) => i.need === need && i.stock > 0)
    .map((item) => ({ item, suited: suits(item.fit, people) }))
    .sort((a, b) => Number(b.suited) - Number(a.suited) || a.item.price - b.item.price);
}

/** Choices the builder may make on its own: the suited ones, else the closest sizes. */
function pool(items: ListItem[], need: Need, people: number) {
  const all = optionsFor(items, need, people);
  const suited = all.filter((o) => o.suited).map((o) => o.item);
  if (suited.length) return suited;
  const size = (f: Fit | null) => (f?.kind === "people" ? f.max : 0);
  const bigEnough = all.filter((o) => size(o.item.fit) >= people).map((o) => o.item);
  if (bigEnough.length) return bigEnough;
  const largest = Math.max(...all.map((o) => size(o.item.fit)));
  return all.filter((o) => size(o.item.fit) === largest).map((o) => o.item);
}

export type Line = { need: Need; item: ListItem };
export type Plan = { lines: Line[]; waiting: Need[]; total: number };

/**
 * `budget` in dirhams; prices in centimes. `locked` are products chosen by hand: never changed.
 * Each need gets a share of the budget and the best-priced model within it; what is left over then
 * goes to the most important needs first.
 */
export function buildList({ items, needs, people, budget, locked = {}, spent = 0 }: { items: ListItem[]; needs: Need[]; people: number; budget: number; locked?: Partial<Record<Need, string>>; spent?: number }): Plan {
  const ordered = NEEDS.filter((n) => needs.includes(n));
  const limit = budget * 100 - spent;
  const chosen = new Map<Need, ListItem>();
  const pools = new Map<Need, ListItem[]>();
  for (const n of ordered) {
    const own = locked[n] ? items.find((i) => i.slug === locked[n]) : undefined;
    if (own) chosen.set(n, own);
    else pools.set(n, pool(items, n, people));
  }
  const sum = () => [...chosen.values()].reduce((s, i) => s + i.price, 0);

  // The cheapest suited model of each need first, dropping the least important needs if even that is too much.
  for (const [n, list] of pools) if (list.length && sum() + list[0].price <= limit) chosen.set(n, list[0]);
  const open = [...pools.keys()].filter((n) => chosen.has(n));
  const weights = open.reduce((s, n) => s + RULES[n].weight, 0);
  const free = limit - [...chosen].filter(([n]) => !pools.has(n)).reduce((s, [, i]) => s + i.price, 0);

  // Then up to each need's share, then the rest by importance. Never above the budget.
  for (const share of [1, 1.35]) {
    for (const n of open) {
      const target = (free * RULES[n].weight * share) / weights;
      const room = limit - sum() + chosen.get(n)!.price;
      const better = pools.get(n)!.filter((i) => i.price <= Math.min(target, room)).at(-1);
      if (better && better.price > chosen.get(n)!.price) chosen.set(n, better);
    }
  }
  const lines = ordered.filter((n) => chosen.has(n)).map((need) => ({ need, item: chosen.get(need)! }));
  return { lines, waiting: ordered.filter((n) => !chosen.has(n)), total: sum() };
}

export type ListState = { people: number; budget: number; needs: Need[] };
export const DEFAULT_LIST: ListState = { people: 4, budget: 12000, needs: ["frigo", "feux", "lavage", "eau", "tv", "four"] };

/** Ready-made lists, each with its own page (/liste/<slug>). Texts are in the dictionaries. */
export const KITS = {
  "premier-logement": { people: 1, budget: 7000, needs: ["frigo", "feux", "lavage", "eau", "cocotte", "tv"] },
  mariage: { people: 2, budget: 20000, needs: ["frigo", "feux", "lavage", "eau", "cocotte", "tv", "four", "aspirateur", "clim", "petrin"] },
  "famille-nombreuse": { people: 6, budget: 30000, needs: ["frigo", "feux", "lavage", "eau", "cocotte", "tv", "four", "congelateur", "petrin", "vaisselle", "clim"] },
  "cuisine-complete": { people: 4, budget: 13000, needs: ["frigo", "feux", "cocotte", "four", "blender", "petrin", "microondes", "friteuse", "cafe"] },
} satisfies Record<string, ListState>;
export type KitSlug = keyof typeof KITS;
export const KIT_SLUGS = Object.keys(KITS) as KitSlug[];

/** Address of a list: everything needed to show it on another phone. */
export function shareHref(slugs: string[], { people, budget }: Pick<ListState, "people" | "budget">) {
  return `/liste?p=${people}&b=${budget}&i=${slugs.join(",")}`;
}
