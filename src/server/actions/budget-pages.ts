"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api } from "@convex/_generated/api";
import { fetchAuthMutation } from "@/lib/convex";
import { ROOM_SLUGS, budgetPath } from "@/lib/budget/rooms";
import { assertAdmin } from "@/lib/session";
import { invalidate, TAGS } from "@/server/cache";
import { pingIndexNow } from "@/server/indexnow";
import { ok, toActionError, type ActionResult } from "./result";

const text = (max: number) => z.string().trim().max(max).optional();
const schema = z.object({
  amount: z.number().int().min(500).max(200000),
  room: z.enum(ROOM_SLUGS),
  title: text(80),
  titleAr: text(80),
  metaDescription: text(180),
  metaDescriptionAr: text(180),
  h1: text(120),
  h1Ar: text(120),
  intro: text(1200),
  introAr: text(1200),
});

/** Admin → Pages budget: texts of one landing page. Empty fields fall back to the generated text. */
export async function saveBudgetPage(input: z.input<typeof schema>): Promise<ActionResult> {
  try {
    await assertAdmin();
    const data = schema.parse(input);
    await fetchAuthMutation(api.budgetPages.upsert, data);
    invalidate(TAGS.budget);
    revalidatePath("/admin/budget-pages");
    pingIndexNow([budgetPath(data.amount, data.room)]);
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "saveBudgetPage");
  }
}

export async function resetBudgetPage(amount: number, room: string): Promise<ActionResult> {
  try {
    await assertAdmin();
    const data = schema.pick({ amount: true, room: true }).parse({ amount, room });
    await fetchAuthMutation(api.budgetPages.remove, data);
    invalidate(TAGS.budget);
    revalidatePath("/admin/budget-pages");
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "resetBudgetPage");
  }
}
