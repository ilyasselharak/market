import "server-only";
import { unstable_cache } from "next/cache";
import { api } from "@convex/_generated/api";
import { DEFAULT_SETTINGS, type StoreSettings } from "@convex/lib/settings";
import { withDefaults } from "@/lib/build-safe";
import { publicQuery } from "@/lib/convex";
import { TAGS } from "@/server/cache";

// Saving in Admin → Paramètres refreshes this immediately (tag "settings");
// changes made directly in Convex show up within 5 minutes.
const cachedSettings = unstable_cache(() => publicQuery(api.catalog.settings, {}), ["store-settings-v2"], { tags: [TAGS.settings], revalidate: 300 });

/** Same values Convex returns for a store whose Admin → Paramètres was never saved. */
export const defaultSettings = (): StoreSettings => ({
  ...DEFAULT_SETTINGS,
  announcement: null,
  facebookUrl: null,
  instagramUrl: null,
  tiktokUrl: null,
  codEnabled: true,
  acceptUnlistedCities: true,
});

/** Never throws: the header, footer and checkout keep working (with defaults) if Convex is unreachable. */
export const getSettings = withDefaults("store settings", cachedSettings, defaultSettings);

export type StoreSettingsData = Awaited<ReturnType<typeof getSettings>>;
