import type { Fact } from "./facts";

/**
 * Who or where an appliance suits, worked out from figures written in the product (litres, kilos,
 * BTU, inches) with the rules of thumb explained in the buying guides. No figure: no advice.
 */
export type Fit =
  | { kind: "people"; min: number; max: number }
  | { kind: "area"; m2: number }
  | { kind: "distance"; min: number; max: number };

type Source = { name: string; category: string | null; facts: Fact[] };

const people = (min: number, max: number): Fit => ({ kind: "people", min, max });
/** First step whose limit is not exceeded. */
const step = (n: number, steps: [limit: number, min: number, max: number][]) => {
  const s = steps.find(([limit]) => n <= limit);
  return s ? people(s[1], s[2]) : null;
};

export function fitOf({ name, category, facts }: Source): Fit | null {
  const of = (k: Fact["k"]) => facts.find((f) => f.k === k)?.n;
  const litres = of("litres");
  switch (category) {
    case "refrigerateurs": {
      if (!litres) return null;
      const max = Math.max(1, Math.round((litres - 100) / 50) + 1);
      return people(Math.max(1, max - 2), max);
    }
    case "congelateurs":
      return litres ? step(litres, [[90, 1, 3], [115, 3, 4], [999, 4, 6]]) : null;
    case "machines-a-laver": {
      const kg = of("kg");
      return kg ? step(kg, [[4.9, 1, 1], [7, 1, 2], [9, 3, 4], [11, 4, 6], [99, 5, 8]]) : null;
    }
    case "lave-vaisselle": {
      const places = Number(name.match(/(\d+)\s*couverts/i)?.[1]);
      return places ? step(places, [[8, 1, 2], [99, 3, 6]]) : null;
    }
    case "cocottes-poeles":
      return litres && /cocotte/i.test(name) ? step(litres, [[3, 1, 2], [5, 2, 3], [6, 3, 4], [8, 5, 6], [10, 6, 8], [99, 8, 10]]) : null;
    case "petrins-machines-a-pates":
      return litres && /p[ée]trin/i.test(name) ? step(litres, [[5, 1, 3], [8, 3, 5], [99, 5, 8]]) : null;
    case "friteuses-sans-huile":
      return litres ? step(litres, [[7, 2, 4], [99, 4, 6]]) : null;
    case "chauffe-eau":
      // Gas models heat on the way: only a tank limits how many people can wash.
      return litres && /[ée]lectrique/i.test(name) ? step(litres, [[40, 1, 2], [99, 2, 4]]) : null;
    case "fours":
      return litres ? step(litres, [[50, 1, 4], [99, 4, 6]]) : null;
    case "climatiseurs": {
      const btu = of("btu");
      const m2 = btu ? ([[9500, 15], [13000, 20], [19000, 30], [99999, 40]] as const).find(([limit]) => btu <= limit)?.[1] : undefined;
      return m2 ? { kind: "area", m2 } : null;
    }
    case "televiseurs": {
      const inches = of("inches");
      const metres = (k: number) => Math.round(inches! * 2.54 * k) / 100;
      return inches ? { kind: "distance", min: Math.round(metres(1.5) * 10) / 10, max: Math.round(metres(2.5) * 10) / 10 } : null;
    }
    default:
      return null;
  }
}
