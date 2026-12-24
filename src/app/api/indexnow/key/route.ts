import { indexNowConfig } from "@/server/indexnow";

/** /<key>.txt (rewritten here by next.config.ts): proves to IndexNow that the key belongs to this site. */
export function GET(req: Request) {
  const cfg = indexNowConfig();
  const filename = new URL(req.url).searchParams.get("filename");
  if (!cfg || filename !== cfg.key) return new Response("Not found", { status: 404 });
  return new Response(cfg.key, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
