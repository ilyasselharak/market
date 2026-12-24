/**
 * Image URL helpers — safe for both server and client.
 *
 * Two kinds of `key`:
 * - "/images/catalog/x.webp": photo shipped with the site (1080 px, plus a 420 px "-s" twin);
 * - anything else: Cloudinary public_id of a photo uploaded in Admin (resized on the fly, f_auto).
 */
const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
const SMALL = 420;

export const isLocalImage = (key: string) => key.startsWith("/images/");
/** Full URL: only the LOCAL demo seed stores those (Electro Darna's public photos, hotlinked). */
export const isRemoteUrl = (key: string) => /^https:\/\//.test(key);

/** Same photo without margins; shipped photos also have a transparent background ("-t" 560 px, "-c" 1080 px). */
export function cutoutUrl(key: string, width = 560) {
  if (isRemoteUrl(key)) return key;
  if (isLocalImage(key)) return key.replace(/\.webp$/, width <= 640 ? "-t.webp" : "-c.webp");
  return `https://res.cloudinary.com/${CLOUD}/image/upload/e_trim/f_auto,q_80,c_limit,w_${width}/${key}`;
}

export function imageUrl(key: string, width = 1200, quality = 80) {
  if (isRemoteUrl(key)) return key;
  if (isLocalImage(key)) return width <= SMALL ? key.replace(/\.webp$/, "-s.webp") : key;
  return `https://res.cloudinary.com/${CLOUD}/image/upload/f_auto,q_${quality},c_limit,w_${width}/${key}`;
}
