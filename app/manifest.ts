import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NEXT TICKET",
    short_name: "NEXT TICKET",
    description:
      "A cinematic movie and TV discovery lobby. Find your next obsession, explore hidden gems, map connections between films, and let NEXT TICKET pick tonight's watch.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0d0b09",
    theme_color: "#0d0b09",
    orientation: "portrait-primary",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}