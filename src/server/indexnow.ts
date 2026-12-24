import "server-only";
import { after } from "next/server";
import { localizePath } from "@/i18n/config";
import { logger } from "@/lib/logger";

/**
 * IndexNow (Bing, Yandex, Seznam…): tells search engines that a page changed. Ready but silent until
 * INDEXNOW_KEY is set (any 8–128 hex/dash characters) and NEXT_PUBLIC_SITE_URL is the real https domain.
 * The key file is served at /<key>.txt (next.config.ts rewrite → /api/indexnow/key).
 * Only called from staff server actions: there is no public endpoint to submit URLs.
 */
export const INDEXNOW_KEY_PATTERN = /^[a-zA-Z0-9-]{8,128}$/;

export function indexNowConfig() {
  const key = process.env.INDEXNOW_KEY?.trim() ?? "";
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (!INDEXNOW_KEY_PATTERN.test(key) || !/^https:\/\/(?!localhost)[^/]+$/.test(site)) return null;
  return { key, site, host: new URL(site).host };
}

/** French and Arabic URLs of the given site paths, sent after the response (never blocks a save). */
export function pingIndexNow(paths: string[]) {
  const cfg = indexNowConfig();
  if (!cfg || !paths.length) return;
  const urlList = [...new Set(paths.flatMap((p) => [`${cfg.site}${localizePath("fr", p)}`, `${cfg.site}${localizePath("ar", p)}`]))].slice(0, 1000);
  after(async () => {
    try {
      const res = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ host: cfg.host, key: cfg.key, keyLocation: `${cfg.site}/${cfg.key}.txt`, urlList }),
      });
      if (!res.ok && res.status !== 202) logger.warn("indexnow refused", { status: res.status });
    } catch (err) {
      logger.warn("indexnow failed", { err: String(err) });
    }
  });
}
