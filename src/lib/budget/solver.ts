/**
 * The budget solver: from a sum and a list of categories ("slots") to ready combinations of real
 * products that fit. Pure functions (no I/O, no Date, no randomness): the same input always gives the
 * same output, on the server (first render, SEO) and in the browser (instant changes).
 *
 * Search: a bounded knapsack over categories — at most one product per category, a few candidates per
 * category spread over the price range, an exhaustive walk with budget pruning, then a diverse pick of
 * the best combinations.
 *
 * Score of a combination (higher is better), all parts in [0, 1]:
 *   0.45 × coverage   share of the slot weights that got a product
 *   0.30 × use        total / budget (money spent wisely, never above the budget)
 *   0.25 × balance    how close the spend per category is to its expected share
 *   − 0.05 per repeated brand (brand diversity)
 */

/** Prices are integers in centimes (MAD × 100), like everywhere in the shop. */
export type SolverItem = {
  id: string;
  price: number;
  category: string;
  brand: string | null;
  inStock: boolean;
  /** Tie-breaker only. */
  salesCount?: number;
};

export type Slot = {
  category: string;
  /** Importance in the room: a fridge counts more than a blender. */
  weight: number;
};

export type Line<T extends SolverItem = SolverItem> = { slot: Slot; item: T };

export type Combination<T extends SolverItem = SolverItem> = {
  /** Stable id: the sorted product ids. */
  key: string;
  lines: Line<T>[];
  total: number;
  left: number;
  score: number;
};

export type SolveOptions = {
  /** How many combinations to return at most (the UI shows them three by three). */
  maxCombinations?: number;
  /** Candidates kept per category before the search (spread over the price range). */
  maxCandidatesPerSlot?: number;
  /** Upper bound on the size of the search: (candidates + 1) ^ slots stays under it. */
  maxSearch?: number;
  /** Out-of-stock products are left out unless this is true (then heavily penalised). */
  includeOutOfStock?: boolean;
  /** At least this many products in a combination (default: 2, or 1 for a single slot). */
  minItems?: number;
  /** Products that must not be proposed (e.g. the product the page is about). */
  excludeIds?: string[];
};

const DEFAULTS = { maxCombinations: 12, maxCandidatesPerSlot: 6, maxSearch: 250_000 } as const;
export const W = { coverage: 0.45, use: 0.3, balance: 0.25, brandRepeat: 0.05, outOfStock: 0.5 } as const;

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Stock first, then best-selling, then id: a total order, so results never depend on input order. */
const byPreference = (a: SolverItem, b: SolverItem) =>
  Number(b.inStock) - Number(a.inStock) || (b.salesCount ?? 0) - (a.salesCount ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * Up to `k` products of one category under `cap`, spread over the price range (cheapest, dearest and
 * evenly spaced between), with different brands preferred at the same price level.
 */
export function pickCandidates<T extends SolverItem>(items: T[], cap: number, k: number): T[] {
  const fit = items.filter((i) => i.price <= cap).sort((a, b) => a.price - b.price || byPreference(a, b));
  if (fit.length <= k) return fit;
  const chosen: T[] = [];
  const seen = new Set<string>();
  const brands = new Set<string>();
  for (let n = 0; n < k; n++) {
    const target = Math.round((n * (fit.length - 1)) / (k - 1));
    // Nearest unchosen product to the target position, preferring a brand not used yet.
    let best: T | undefined;
    let bestCost = Infinity;
    for (let i = 0; i < fit.length; i++) {
      const it = fit[i];
      if (seen.has(it.id)) continue;
      const cost = Math.abs(i - target) + (it.brand && brands.has(it.brand) ? 1.5 : 0) + (it.inStock ? 0 : 3);
      if (cost < bestCost) {
        bestCost = cost;
        best = it;
      }
    }
    if (!best) break;
    chosen.push(best);
    seen.add(best.id);
    if (best.brand) brands.add(best.brand);
  }
  return chosen.sort((a, b) => a.price - b.price);
}

export type ScoreParts = { coverage: number; use: number; balance: number; brandRepeats: number; outOfStock: number; score: number };

/** Score of a set of lines; `ref` = typical price per category (for the balance). */
export function scoreLines(lines: Line[], slots: Slot[], budget: number, ref: Map<string, number>): ScoreParts {
  const totalWeight = slots.reduce((s, x) => s + x.weight, 0) || 1;
  const total = lines.reduce((s, l) => s + l.item.price, 0);
  const coverage = lines.reduce((s, l) => s + l.slot.weight, 0) / totalWeight;
  const use = budget > 0 ? Math.min(1, total / budget) : 0;
  // Expected share of each filled slot = weight × typical price, normalised over the filled slots.
  const expected = lines.map((l) => l.slot.weight * (ref.get(l.slot.category) || l.item.price));
  const expSum = expected.reduce((s, x) => s + x, 0) || 1;
  const drift = total > 0 ? lines.reduce((s, l, i) => s + Math.abs(l.item.price / total - expected[i] / expSum), 0) / 2 : 1;
  const balance = lines.length <= 1 ? 0.5 : 1 - drift;
  const brands = lines.map((l) => l.item.brand?.toLowerCase()).filter((b): b is string => Boolean(b));
  const brandRepeats = brands.length - new Set(brands).size;
  const outOfStock = lines.filter((l) => !l.item.inStock).length;
  const score = W.coverage * coverage + W.use * use + W.balance * balance - W.brandRepeat * brandRepeats - W.outOfStock * outOfStock;
  return { coverage, use, balance, brandRepeats, outOfStock, score };
}

const keyOf = (lines: Line[]) => lines.map((l) => l.item.id).sort().join("+");

/** Share of products two combinations have in common (Jaccard). */
export function overlap(a: Combination, b: Combination) {
  const A = new Set(a.lines.map((l) => l.item.id));
  const B = new Set(b.lines.map((l) => l.item.id));
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter || 1);
}

export type SolveResult<T extends SolverItem> = {
  combinations: Combination<T>[];
  /** Slots with no product at all under the budget. */
  unreachable: string[];
  /** How many combinations were looked at (for tests and tuning). */
  explored: number;
};

/**
 * Ready combinations for `budget` (centimes) over `slots`. One product per category, never above the
 * budget, at least `minItems` products, ranked by score and picked so that each shown combination
 * differs from the ones above it.
 */
export function solveBudget<T extends SolverItem>(pool: T[], slots: Slot[], budget: number, options: SolveOptions = {}): SolveResult<T> {
  const o = { ...DEFAULTS, ...options };
  const exclude = new Set(o.excludeIds ?? []);
  const usable = pool.filter((p) => p.price > 0 && !exclude.has(p.id) && (o.includeOutOfStock || p.inStock));
  // One slot per category, most important first (the order of the walk).
  const uniq = [...new Map(slots.filter((s) => s.weight > 0).map((s) => [s.category, s])).values()].sort((a, b) => b.weight - a.weight || a.category.localeCompare(b.category));

  const byCat = new Map<string, T[]>();
  for (const p of usable) byCat.set(p.category, [...(byCat.get(p.category) ?? []), p]);
  const ref = new Map(uniq.map((s) => [s.category, median((byCat.get(s.category) ?? []).filter((p) => p.price <= budget).map((p) => p.price))]));

  const live = uniq.filter((s) => (byCat.get(s.category) ?? []).some((p) => p.price <= budget));
  const unreachable = uniq.filter((s) => !live.includes(s)).map((s) => s.category);
  if (!live.length || budget <= 0) return { combinations: [], unreachable, explored: 0 };

  // Fewer candidates per slot when there are many slots, so the walk stays bounded.
  const k = Math.max(2, Math.min(o.maxCandidatesPerSlot, Math.floor(Math.pow(o.maxSearch, 1 / live.length)) - 1));
  const cands = live.map((s) => pickCandidates(byCat.get(s.category) ?? [], budget, k));
  // Cheapest possible spend of the remaining slots is 0 (a slot may stay empty), so pruning is on the
  // budget only; cheapest-first order lets the walk stop a slot as soon as a price is too high.
  const minItems = o.minItems ?? Math.min(2, live.length);

  const found: Combination<T>[] = [];
  let explored = 0;
  const lines: Line<T>[] = [];
  const walk = (i: number, total: number) => {
    if (i === live.length) {
      explored++;
      if (lines.length < minItems) return;
      const parts = scoreLines(lines, uniq, budget, ref);
      found.push({ key: keyOf(lines), lines: [...lines], total, left: budget - total, score: parts.score });
      return;
    }
    walk(i + 1, total); // slot left empty
    for (const item of cands[i]) {
      if (total + item.price > budget) break; // sorted by price: the next ones are dearer
      lines.push({ slot: live[i], item });
      walk(i + 1, total + item.price);
      lines.pop();
    }
  };
  walk(0, 0);

  // A single product can be the only answer for a small budget.
  if (!found.length && minItems > 1) return solveBudget(pool, slots, budget, { ...options, minItems: 1 });

  found.sort((a, b) => b.score - a.score || b.total - a.total || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return { combinations: pickDiverse(found, o.maxCombinations), unreachable, explored };
}

/**
 * Best first; then, in a first pass, each next one shares less than a third of its products with every
 * kept one and its main product (heaviest slot) appears at most twice. Later passes relax the rules so
 * the list still fills up when the catalogue is small.
 */
export function pickDiverse<T extends SolverItem>(sorted: Combination<T>[], max: number): Combination<T>[] {
  const out: Combination<T>[] = [];
  const anchorOf = (c: Combination<T>) => c.lines.reduce((a, l) => (l.slot.weight > a.slot.weight ? l : a), c.lines[0]).item.id;
  const anchors = new Map<string, number>();
  const passes: { limit: number; perAnchor: number }[] = [
    { limit: 0.34, perAnchor: 2 },
    { limit: 0.5, perAnchor: 3 },
    { limit: 0.75, perAnchor: Infinity },
    { limit: 0.99, perAnchor: Infinity },
  ];
  for (const { limit, perAnchor } of passes) {
    for (const c of sorted) {
      if (out.length >= max) return out;
      if (out.some((x) => x.key === c.key)) continue;
      const a = anchorOf(c);
      if ((anchors.get(a) ?? 0) >= perAnchor) continue;
      if (out.every((x) => overlap(x, c) < limit)) {
        out.push(c);
        anchors.set(a, (anchors.get(a) ?? 0) + 1);
      }
    }
  }
  return out;
}

/** Other products of the same category that keep the combination within the budget (for "Changer"). */
export function alternativesFor<T extends SolverItem>(combo: Pick<Combination<T>, "lines" | "total">, lineIndex: number, pool: T[], budget: number, limit = 8): T[] {
  const current = combo.lines[lineIndex]?.item;
  if (!current) return [];
  const inCombo = new Set(combo.lines.map((l) => l.item.id));
  const room = budget - (combo.total - current.price);
  return pool
    .filter((p) => p.category === current.category && p.inStock && !inCombo.has(p.id) && p.price > 0 && p.price <= room)
    .sort((a, b) => b.price - a.price || byPreference(a, b))
    .slice(0, limit);
}

/** Replaces one line and recomputes the totals (the score is kept: the shopper chose). */
export function swapLine<T extends SolverItem>(combo: Combination<T>, lineIndex: number, next: T, budget: number): Combination<T> {
  const lines = combo.lines.map((l, i) => (i === lineIndex ? { slot: l.slot, item: next } : l));
  const total = lines.reduce((s, l) => s + l.item.price, 0);
  if (total > budget) throw new Error("swap would exceed the budget");
  return { ...combo, lines, total, left: budget - total, key: keyOf(lines) };
}

/**
 * "The best products that fit": in-stock products of the slots under the budget, dearest first,
 * taken category by category in turn so that one category does not fill the whole list.
 */
export function bestFits<T extends SolverItem>(pool: T[], slots: Slot[], budget: number, limit = 8): T[] {
  const order = [...slots].sort((a, b) => b.weight - a.weight);
  const lists = order.map((s) => pool.filter((p) => p.category === s.category && p.inStock && p.price > 0 && p.price <= budget).sort((a, b) => b.price - a.price || byPreference(a, b)));
  const out: T[] = [];
  for (let round = 0; out.length < limit && lists.some((l) => l.length > round); round++) {
    for (const l of lists) if (l[round] && out.length < limit) out.push(l[round]);
  }
  return out;
}
