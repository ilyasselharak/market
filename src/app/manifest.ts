import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Market Electro, électroménager au Maroc",
    short_name: "Market Electro",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#d8ccf6",
    lang: "fr-MA",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
