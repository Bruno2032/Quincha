import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Quincha · Comida & Encuentro",
    short_name: "Quincha",
    start_url: "/",
    display: "standalone",
    background_color: "#F2ECE2",
    theme_color: "#171310",
    icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
