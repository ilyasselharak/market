import { roomOfCategory, ROOM_SLOTS } from "./rooms";
import { solveBudget, type Combination, type SolverItem } from "./solver";

/**
 * "Ce qui va avec dans votre budget": the product of the page plus products of the other categories of
 * its room, the whole set within `budget` (centimes). The product is always the first line.
 */
export function goesWith<T extends SolverItem>(product: T, pool: T[], budget: number, max = 3): Combination<T>[] {
  const room = roomOfCategory(product.category);
  const rest = budget - product.price;
  if (!room || rest <= 0) return [];
  const slots = ROOM_SLOTS[room].filter((s) => s.category !== product.category);
  const { combinations } = solveBudget(pool, slots, rest, { excludeIds: [product.id], minItems: 1, maxCombinations: max });
  const own = { slot: { category: product.category, weight: 0 }, item: product };
  return combinations.map((c) => ({
    ...c,
    key: `${product.id}+${c.key}`,
    lines: [own, ...c.lines],
    total: c.total + product.price,
    left: budget - c.total - product.price,
  }));
}
