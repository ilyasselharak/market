import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalQuery } from "./_generated/server";

/**
 * Sends every new order to the Electro Darna admin.
 * Convex env: ELECTRODARNA_ORDERS_URL (full URL of its orders endpoint), ELECTRODARNA_ORDERS_KEY (this shop's own key).
 * Without them nothing is sent and the shop works as before.
 */

export type DarnaOrder = {
  number: string;
  createdAt: number;
  customer: { name: string; phone: string; city: string; address: string; email?: string; note?: string };
  items: { name: string; sku?: string; quantity: number; unitPrice: number; lineTotal: number }[];
  subtotal: number; // MAD, like every amount here
  discount: number;
  deliveryFee: number;
  total: number;
  paymentMethod?: string;
};

type OrderFields = Pick<
  Doc<"orders">,
  "_creationTime" | "number" | "fullName" | "phone" | "email" | "city" | "address" | "customerNote" | "items" | "subtotal" | "shippingFee" | "total"
>;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** Wait before each new try when Electro Darna cannot be reached; after the last one we stop. */
const RETRY_DELAYS = [MINUTE, 5 * MINUTE, 30 * MINUTE, 2 * HOUR, 12 * HOUR, 24 * HOUR];
const RESEND_PAGE = 100;
const RESEND_SPACING_MS = 200;

/** Orders are stored in centimes, Electro Darna expects MAD. */
const mad = (centimes: number) => centimes / 100;

export function toDarnaOrder(o: OrderFields): DarnaOrder {
  return {
    number: o.number,
    createdAt: Math.round(o._creationTime),
    customer: {
      name: o.fullName,
      phone: o.phone,
      city: o.city,
      address: o.address,
      ...(o.email && { email: o.email }),
      ...(o.customerNote && { note: o.customerNote }),
    },
    items: o.items.map((i) => ({
      name: i.name,
      ...(i.sku && { sku: i.sku }),
      quantity: i.quantity,
      unitPrice: mad(i.unitPrice),
      lineTotal: mad(i.lineTotal),
    })),
    subtotal: mad(o.subtotal),
    discount: 0, // this shop has no order discounts
    deliveryFee: mad(o.shippingFee),
    total: mad(o.total),
    paymentMethod: "cod", // the only method in the schema (CASH_ON_DELIVERY)
  };
}

export const read = internalQuery({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }): Promise<DarnaOrder | null> => {
    const order = await ctx.db.get(orderId);
    return order && toDarnaOrder(order);
  },
});

/** Scheduled by orders.create. Sending the same order twice is safe: Electro Darna knows its number. */
export const send = internalAction({
  args: { orderId: v.id("orders"), attempt: v.optional(v.number()) },
  handler: async (ctx, { orderId, attempt = 0 }): Promise<null> => {
    const url = process.env.ELECTRODARNA_ORDERS_URL;
    const key = process.env.ELECTRODARNA_ORDERS_KEY;
    if (!url || !key) {
      console.log("Order not sent to Electro Darna: ELECTRODARNA_ORDERS_URL / ELECTRODARNA_ORDERS_KEY are not set.");
      return null;
    }
    const order = await ctx.runQuery(internal.darnaOrders.read, { orderId });
    if (!order) return null;

    let problem: string;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(order),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) return null;
      if (res.status === 400) {
        // The body itself is refused: trying again would not help.
        console.error(`Order ${order.number} refused by Electro Darna: ${await res.text().catch(() => "")}`);
        return null;
      }
      problem = `status ${res.status}`;
    } catch {
      problem = "network error";
    }

    const delay = RETRY_DELAYS[attempt];
    if (delay === undefined) console.error(`Order ${order.number} not sent to Electro Darna after ${attempt + 1} tries (${problem}).`);
    else await ctx.scheduler.runAfter(delay, internal.darnaOrders.send, { orderId, attempt: attempt + 1 });
    return null;
  },
});

export const idsSince = internalQuery({
  args: { since: v.number(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { since, paginationOpts }) => {
    const res = await ctx.db.query("orders").withIndex("by_creation_time", (q) => q.gte("_creationTime", since)).paginate(paginationOpts);
    return { ids: res.page.map((o) => o._id), cursor: res.continueCursor, isDone: res.isDone };
  },
});

/** For orders missed before the keys were set: npx convex run --prod darnaOrders:resend '{"since": <ms>}'. Safe to repeat. */
export const resend = internalAction({
  args: { since: v.number() },
  handler: async (ctx, { since }): Promise<{ scheduled: number }> => {
    let scheduled = 0;
    let cursor: string | null = null;
    for (;;) {
      const page: { ids: Id<"orders">[]; cursor: string; isDone: boolean } = await ctx.runQuery(internal.darnaOrders.idsSince, {
        since,
        paginationOpts: { numItems: RESEND_PAGE, cursor },
      });
      for (const orderId of page.ids) await ctx.scheduler.runAfter(scheduled++ * RESEND_SPACING_MS, internal.darnaOrders.send, { orderId });
      if (page.isDone) return { scheduled };
      cursor = page.cursor;
    }
  },
});
