import "server-only";
import { unstable_cache } from "next/cache";
import { api } from "@convex/_generated/api";
import type { DeliveryConfig } from "@convex/lib/delivery";
import { withDefaults } from "@/lib/build-safe";
import { publicQuery } from "@/lib/convex";
import { TAGS } from "@/server/cache";
import { defaultSettings } from "@/server/queries/settings";

// Delivery zones + payment switches. Saving zones/payment in Admin refreshes the "settings" tag.
const cachedDeliveryConfig = unstable_cache(() => publicQuery(api.delivery.config, {}), ["delivery-config", "v1"], { tags: [TAGS.settings], revalidate: 300 });

/** No zones yet: every city gets the store-wide fee. Display only — Convex prices the order itself. */
const defaultDeliveryConfig = (): DeliveryConfig => {
  const s = defaultSettings();
  return { zones: [], defaultFee: s.shippingFee, freeShippingThreshold: s.freeShippingThreshold, codEnabled: s.codEnabled, acceptUnlistedCities: s.acceptUnlistedCities };
};

/** Never throws (defaults when Convex is unreachable). */
export const getDeliveryConfig = withDefaults("delivery config", cachedDeliveryConfig, defaultDeliveryConfig);
export type DeliveryConfigData = Awaited<ReturnType<typeof getDeliveryConfig>>;
