import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sembella Home, électroménager au Maroc",
    short_name: "Sembella Home",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#d8ccf6",
    lang: "fr-MA",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
