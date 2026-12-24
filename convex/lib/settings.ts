import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** Contact details are unknown until Admin → Paramètres is filled: empty values are hidden on the site. */
export const DEFAULT_SETTINGS = {
  storeName: "Market Electro",
  tagline: "La maison équipée, au budget près",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  // No fee and no free-delivery threshold until the shop sets them (Admin → Paramètres / Livraison):
  // the checkout then says the fee is confirmed by phone, never "free".
  shippingFee: 0,
  freeShippingThreshold: 0,
};

export type StoreSettings = Omit<Doc<"settings">, "_id" | "_creationTime" | "updatedAt" | "announcement" | "facebookUrl" | "instagramUrl" | "tiktokUrl" | "codEnabled" | "acceptUnlistedCities"> & {
  codEnabled: boolean;
  acceptUnlistedCities: boolean;
  announcement: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
};

export async function readSettings(ctx: QueryCtx | MutationCtx): Promise<StoreSettings> {
  const s = await ctx.db.query("settings").first();
  const base = { ...DEFAULT_SETTINGS, facebookUrl: undefined, instagramUrl: undefined, tiktokUrl: undefined, ...(s ?? {}) };
  return {
    storeName: base.storeName,
    tagline: base.tagline,
    phone: base.phone,
    whatsapp: base.whatsapp,
    email: base.email,
    address: base.address,
    shippingFee: base.shippingFee,
    freeShippingThreshold: base.freeShippingThreshold,
    announcement: s?.announcement ?? null,
    facebookUrl: base.facebookUrl ?? null,
    instagramUrl: base.instagramUrl ?? null,
    tiktokUrl: base.tiktokUrl ?? null,
    codEnabled: s?.codEnabled ?? true,
    acceptUnlistedCities: s?.acceptUnlistedCities ?? true,
  };
}
