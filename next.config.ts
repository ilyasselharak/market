import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const convex = (process.env.NEXT_PUBLIC_CONVEX_URL ?? "").trim().replace(/\/+$/, "");
const https = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");

/**
 * 'unsafe-inline' stays for scripts: pages are prerendered, so Next's inline scripts cannot carry a
 * per-request nonce. The policy still blocks scripts, connections, frames and forms of other sites.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // data/blob: previews in Admin. Electro Darna photos come from its Convex storage.
  "img-src 'self' data: blob: https://res.cloudinary.com https://*.convex.cloud https://*.convex.site",
  "font-src 'self' data:",
  `connect-src 'self' ${convex} ${convex.replace(/^http/, "ws")}${dev ? " ws:" : ""} https://api.cloudinary.com`,
  "form-action 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(https ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];
const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

const nextConfig: NextConfig = {
  env: {
    // The cloud name is public. Fall back to the server variable so image URLs never miss it.
    NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME || "",
  },
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  images: {
    // Photos use their own loader (src/components/shared/store-image.tsx); the optimiser stays closed to other sites.
    qualities: [75, 80],
    remotePatterns: [],
  },
  experimental: {
    serverActions: { bodySizeLimit: "1mb" },
  },
  async rewrites() {
    // IndexNow key file: /<key>.txt → answered only when it matches INDEXNOW_KEY (src/server/indexnow.ts).
    return [{ source: "/:filename([a-zA-Z0-9-]{8,128}).txt", destination: "/api/indexnow/key?filename=:filename" }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: noindex },
      { source: "/api/:path*", headers: noindex },
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
    ];
  },
};

export default nextConfig;
