// One place for the text Google and social apps show about the site.
// Set NEXT_PUBLIC_SITE_URL to your real address (for example https://dezenexpress.com)
// once you have a custom domain. Until then the Vercel address is used.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://dezennmart-logistics.vercel.app"
).replace(/\/$/, "");

export const SITE_NAME = "DezenExpress";
export const SITE_TITLE = "DezenExpress | Rides & Deliveries in Nigeria";
export const SITE_DESCRIPTION =
  "Book a ride or send a package with DezenExpress. Pay by bank transfer, follow your trip live, or sign in as a rider or logistics provider.";
