import { ImageResponse } from "next/og";

// Fallback social sharing image (used when no image is set in Admin → SEO).
// Served as a plain route instead of the `opengraph-image` file convention, because that
// convention overrides every page's own og:image (product and category photos).
const size = { width: 1200, height: 630 };

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "#d8ccf6", color: "#2f1a12" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="88" height="88" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#4a2617"/><rect x="13" y="17" width="34" height="34" rx="5" fill="none" stroke="#d8ccf6" strokeWidth="5"/><path d="M21 31l10 10 22-29" fill="none" stroke="#e1f25c" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: -2 }}>Market Electro</div>
        </div>
        <div style={{ display: "flex", fontSize: 82, fontWeight: 700, letterSpacing: -3, lineHeight: 1.1, maxWidth: 1000 }}>La liste de la maison, sans dépasser votre budget.</div>
        <div style={{ fontSize: 30 }}>Livraison partout au Maroc, paiement à la livraison</div>
      </div>
    ),
    size,
  );
}
