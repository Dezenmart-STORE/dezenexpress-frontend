import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Private pages are kept out of Google with a "noindex" header (see next.config.ts), which
// Google can only see if it is allowed to crawl them, so we don't block them here.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}