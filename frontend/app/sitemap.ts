import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Only the public pages. Everything else needs a sign-in, so there is nothing for Google to show.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/express/customer`, changeFrequency: "monthly", priority: 0.8 },
  ];
}