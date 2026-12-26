import { describe, expect, it } from "vitest";
import { toDarnaOrder } from "../convex/darnaOrders";

const order: Parameters<typeof toDarnaOrder>[0] = {
  _creationTime: 1798250000000.25,
  number: "ME261226-AB12",
  fullName: "Test Client",
  phone: "0600000000",
  city: "Fès",
  address: "1 rue Test",
  items: [
    { name: "Four", sku: "F-1", imageKey: "img", unitPrice: 199_000, quantity: 2, lineTotal: 398_000 },
    { name: "Câble", sku: "", unitPrice: 1_995, quantity: 1, lineTotal: 1_995 },
  ],
  subtotal: 399_995,
  shippingFee: 4_000,
  total: 403_995,
};

describe("toDarnaOrder", () => {
  it("converts centimes to MAD and leaves out what the order does not have", () => {
    expect(toDarnaOrder(order)).toStrictEqual({
      number: "ME261226-AB12",
      createdAt: 1798250000000,
      customer: { name: "Test Client", phone: "0600000000", city: "Fès", address: "1 rue Test" },
      items: [
        { name: "Four", sku: "F-1", quantity: 2, unitPrice: 1990, lineTotal: 3980 },
        { name: "Câble", quantity: 1, unitPrice: 19.95, lineTotal: 19.95 },
      ],
      subtotal: 3999.95,
      discount: 0,
      deliveryFee: 40,
      total: 4039.95,
      paymentMethod: "cod",
    });
  });
  it("sends the email and the customer's note when present", () => {
    expect(toDarnaOrder({ ...order, email: "a@b.c", customerNote: "Appeler avant" }).customer).toMatchObject({ email: "a@b.c", note: "Appeler avant" });
  });
});
