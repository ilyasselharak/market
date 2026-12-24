import { describe, expect, it } from "vitest";
import { alternativesFor, bestFits, overlap, pickCandidates, solveBudget, swapLine, type SolverItem, type Slot } from "../src/lib/budget/solver";
import { goesWith } from "../src/lib/budget/goes-with";
import { budgetAround, parseAmount, parsePieces, slotsFor, ROOM_SLOTS } from "../src/lib/budget/rooms";

const DH = (n: number) => n * 100;
let n = 0;
const item = (category: string, priceDh: number, brand: string | null = null, inStock = true): SolverItem => ({ id: `p${++n}-${category}`, category, price: DH(priceDh), brand, inStock });

const kitchen: SolverItem[] = [
  item("refrigerateurs", 999, "Nexon"), item("refrigerateurs", 1999, "Alaska"), item("refrigerateurs", 2700, "Alaska"), item("refrigerateurs", 6100, "LG"),
  item("plaques-de-cuisson", 429, "Venezia"), item("plaques-de-cuisson", 849, "Venezia"), item("plaques-de-cuisson", 1499, "Active chef"),
  item("fours", 999, "Maclay"), item("fours", 1400, "Itimat"), item("fours", 2399, "Candy"),
  item("micro-ondes", 1049, "Daiko"),
  item("lave-vaisselle", 2299, "Sinken"), item("lave-vaisselle", 3999, "Whirlpool"),
  item("congelateurs", 1799, "Goldenstar"),
  item("refrigerateurs", 1500, "Roch", false),
];
const slots: Slot[] = ROOM_SLOTS.cuisine;

describe("solveBudget", () => {
  it("never goes above the budget and puts at most one product per category", () => {
    for (const budget of [1500, 3000, 5000, 7000, 10000, 20000]) {
      const { combinations } = solveBudget(kitchen, slots, DH(budget));
      expect(combinations.length).toBeGreaterThan(0);
      for (const c of combinations) {
        expect(c.total).toBeLessThanOrEqual(DH(budget));
        expect(c.left).toBe(DH(budget) - c.total);
        expect(c.total).toBe(c.lines.reduce((s, l) => s + l.item.price, 0));
        const cats = c.lines.map((l) => l.item.category);
        expect(new Set(cats).size).toBe(cats.length);
      }
    }
  });

  it("returns combinations of at least two products when the budget allows it", () => {
    const { combinations } = solveBudget(kitchen, slots, DH(5000));
    for (const c of combinations) expect(c.lines.length).toBeGreaterThanOrEqual(2);
  });

  it("falls back to a single product when only one fits", () => {
    const { combinations } = solveBudget(kitchen, slots, DH(1000));
    expect(combinations.length).toBeGreaterThan(0);
    expect(combinations.every((c) => c.lines.length === 1)).toBe(true);
  });

  it("returns nothing for a budget below the cheapest product", () => {
    expect(solveBudget(kitchen, slots, DH(100)).combinations).toEqual([]);
  });

  it("leaves out-of-stock products unless asked", () => {
    const outId = kitchen.find((p) => !p.inStock)!.id;
    const { combinations } = solveBudget(kitchen, slots, DH(8000));
    expect(combinations.some((c) => c.lines.some((l) => l.item.id === outId))).toBe(false);
  });

  it("prefers in-stock products even when out-of-stock ones are allowed", () => {
    const { combinations } = solveBudget(kitchen, slots, DH(8000), { includeOutOfStock: true });
    expect(combinations[0].lines.every((l) => l.item.inStock)).toBe(true);
  });

  it("respects the maximum number of combinations", () => {
    expect(solveBudget(kitchen, slots, DH(15000), { maxCombinations: 4 }).combinations.length).toBeLessThanOrEqual(4);
  });

  it("returns diverse combinations: the first three share at most half of their products", () => {
    const { combinations } = solveBudget(kitchen, slots, DH(10000));
    const top = combinations.slice(0, 3);
    expect(top.length).toBe(3);
    for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) expect(overlap(top[i], top[j])).toBeLessThanOrEqual(0.5);
    expect(new Set(combinations.map((c) => c.key)).size).toBe(combinations.length);
  });

  it("does not repeat the same main product in more than two of the first combinations", () => {
    const { combinations } = solveBudget(kitchen, slots, DH(9000));
    const fridges = combinations.slice(0, 4).map((c) => c.lines.find((l) => l.item.category === "refrigerateurs")?.item.id).filter(Boolean);
    const counts = new Map<string, number>();
    for (const f of fridges) counts.set(f!, (counts.get(f!) ?? 0) + 1);
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(2);
  });

  it("ranks by budget use and balance: the best one uses most of a generous budget", () => {
    const { combinations } = solveBudget(kitchen, slots, DH(10000));
    expect(combinations[0].total).toBeGreaterThan(DH(7000));
    const scores = combinations.map((c) => c.score);
    expect(Math.max(...scores)).toBe(combinations[0].score);
  });

  it("penalises two products of the same brand", () => {
    const pool = [item("refrigerateurs", 2000, "Same"), item("fours", 1000, "Same"), item("fours", 1000, "Other")];
    const { combinations } = solveBudget(pool, [{ category: "refrigerateurs", weight: 10 }, { category: "fours", weight: 5 }], DH(3000));
    expect(combinations[0].lines.map((l) => l.item.brand)).toEqual(["Same", "Other"]);
  });

  it("is deterministic and independent of the input order", () => {
    const a = solveBudget(kitchen, slots, DH(9000)).combinations.map((c) => c.key);
    const b = solveBudget([...kitchen].reverse(), slots, DH(9000)).combinations.map((c) => c.key);
    expect(b).toEqual(a);
  });

  it("reports categories with nothing under the budget", () => {
    const { unreachable } = solveBudget(kitchen, slots, DH(2000));
    expect(unreachable).toContain("lave-vaisselle");
  });

  it("stays bounded with many categories (Toute la maison)", () => {
    const pool: SolverItem[] = [];
    const house = slotsFor("toute-la-maison", ["cuisine", "linge", "salon-tv", "climatisation-chauffage", "petit-electromenager"]);
    for (const s of house) for (let i = 0; i < 15; i++) pool.push(item(s.category, 300 + i * 250, `B${i % 5}`));
    const t = performance.now();
    const { combinations, explored } = solveBudget(pool, house, DH(20000));
    expect(performance.now() - t).toBeLessThan(2000);
    expect(explored).toBeLessThanOrEqual(250_000);
    expect(combinations.length).toBeGreaterThan(3);
  });

  it("excludes the given ids", () => {
    const id = kitchen[0].id;
    const { combinations } = solveBudget(kitchen, slots, DH(5000), { excludeIds: [id] });
    expect(combinations.some((c) => c.lines.some((l) => l.item.id === id))).toBe(false);
  });
});

describe("pickCandidates", () => {
  it("spreads the choice over the price range, cheapest and dearest included", () => {
    const list = Array.from({ length: 20 }, (_, i) => item("tv", 1000 + i * 100, `B${i}`));
    const picked = pickCandidates(list, DH(10000), 5);
    expect(picked).toHaveLength(5);
    expect(picked[0].price).toBe(DH(1000));
    expect(picked[4].price).toBe(DH(2900));
  });
  it("keeps only products under the cap", () => {
    const list = [item("tv", 1000), item("tv", 5000)];
    expect(pickCandidates(list, DH(2000), 5).map((p) => p.price)).toEqual([DH(1000)]);
  });
});

describe("swap", () => {
  it("lists same-category alternatives that keep the total within budget", () => {
    const budget = DH(6000);
    const combo = solveBudget(kitchen, slots, budget).combinations[0];
    combo.lines.forEach((line, i) => {
      for (const alt of alternativesFor(combo, i, kitchen, budget)) {
        expect(alt.category).toBe(line.item.category);
        expect(alt.id).not.toBe(line.item.id);
        expect(alt.inStock).toBe(true);
        expect(combo.total - line.item.price + alt.price).toBeLessThanOrEqual(budget);
      }
    });
  });
  it("swapLine updates total, money left and key", () => {
    const budget = DH(6000);
    // A combination that leaves room for at least one swap.
    const combo = solveBudget(kitchen, slots, budget).combinations.find((c) => c.lines.some((_, k) => alternativesFor(c, k, kitchen, budget).length > 0))!;
    expect(combo).toBeDefined();
    const i = combo.lines.findIndex((_, k) => alternativesFor(combo, k, kitchen, budget).length > 0);
    const alt = alternativesFor(combo, i, kitchen, budget)[0];
    const next = swapLine(combo, i, alt, budget);
    expect(next.lines[i].item.id).toBe(alt.id);
    expect(next.total).toBe(combo.total - combo.lines[i].item.price + alt.price);
    expect(next.left).toBe(budget - next.total);
    expect(next.key).not.toBe(combo.key);
  });
  it("swapLine refuses to exceed the budget", () => {
    const combo = solveBudget(kitchen, slots, DH(3000)).combinations[0];
    const dear = item(combo.lines[0].item.category, 50000);
    expect(() => swapLine(combo, 0, dear, DH(3000))).toThrow();
  });
});

describe("bestFits", () => {
  it("returns in-stock products under the budget, mixing categories", () => {
    const list = bestFits(kitchen, slots, DH(3000), 6);
    expect(list.length).toBe(6);
    expect(list.every((p) => p.inStock && p.price <= DH(3000))).toBe(true);
    expect(new Set(list.slice(0, 4).map((p) => p.category)).size).toBe(4);
  });
});

describe("goesWith", () => {
  it("starts with the product and fits the whole set in the budget", () => {
    const fridge = kitchen[1];
    const combos = goesWith(fridge, kitchen, DH(5000));
    expect(combos.length).toBeGreaterThan(0);
    for (const c of combos) {
      expect(c.lines[0].item.id).toBe(fridge.id);
      expect(c.total).toBeLessThanOrEqual(DH(5000));
      expect(c.lines.filter((l) => l.item.category === "refrigerateurs")).toHaveLength(1);
    }
  });
  it("returns nothing when the product alone uses the budget", () => {
    expect(goesWith(kitchen[3], kitchen, DH(5000))).toEqual([]);
  });
});

describe("amounts and rooms", () => {
  it("parses typed amounts in French and Arabic", () => {
    expect(parseAmount("5 000")).toBe(5000);
    expect(parseAmount("5.000 DH")).toBe(5000);
    expect(parseAmount("٥٠٠٠ درهم")).toBe(5000);
    expect(parseAmount("12345")).toBe(12300);
    expect(parseAmount("10")).toBe(500);
    expect(parseAmount("999999")).toBe(100000);
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("")).toBeNull();
  });
  it("builds Toute la maison from the chosen rooms", () => {
    const all = slotsFor("toute-la-maison", ["cuisine", "linge"]).map((s) => s.category);
    expect(all).toContain("refrigerateurs");
    expect(all).toContain("machines-a-laver");
    expect(all).not.toContain("televiseurs");
    expect(parsePieces("cuisine,foo,linge")).toEqual(["cuisine", "linge"]);
  });
  it("suggests a budget above the product price", () => {
    expect(budgetAround(DH(2700))).toBe(5000);
    expect(budgetAround(DH(50000))).toBe(30000);
  });
});
