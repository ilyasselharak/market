import { ImageResponse } from "next/og";

// Raster logo for Organization JSON-LD (Google prefers PNG/JPG to SVG). Same mark as /icon.svg.
export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#4a2617" }}>
        <svg width="512" height="512" viewBox="0 0 64 64"><rect x="13" y="17" width="34" height="34" rx="5" fill="none" stroke="#d8ccf6" strokeWidth="5" /><path d="M21 31l10 10 22-29" fill="none" stroke="#e1f25c" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    ),
    { width: 512, height: 512 },
  );
}
