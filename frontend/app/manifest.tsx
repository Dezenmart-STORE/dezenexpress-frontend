import type { MetadataRoute } from "next";

// Served at /manifest.webmanifest — this is what makes the site installable.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "DezenExpress",
    short_name: "DezenExpress",
    description:
      "Book rides and deliveries, take trips as a rider, or manage logistics orders.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b0b0d",
    theme_color: "#0b0b0d",
    categories: ["travel", "business"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    // Long-press the home-screen icon (Android) to jump straight to these.
    shortcuts: [
      {
        name: "Book a ride",
        url: "/express/customer/book-ride",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        ],
      },
      {
        name: "Send a package",
        url: "/express/customer/book-delivery",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        ],
      },
      {
        name: "Rider app",
        url: "/express/rider",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        ],
      },
    ],
  };
}
