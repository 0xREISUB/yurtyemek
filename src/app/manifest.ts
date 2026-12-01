import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Yurtta ne var?",
    short_name: "Yurt Yemek",
    description: "Yurdun günlük kahvaltı ve akşam yemeği listesi.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6c79a",
    theme_color: "#f6c79a",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
