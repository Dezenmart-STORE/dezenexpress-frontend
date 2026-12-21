import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self), payment=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  {
    // Only directives that cannot break the app: no framing, no <base> or
    // plugin tricks, forms only post to ourselves.
    key: "Content-Security-Policy",
    value:
      "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
];

// Screens that need a sign-in (or only process a redirect): never show these in Google.
const PRIVATE_PATHS = [
  "/admin",
  "/auth/:path*",
  "/chats",
  "/dashboard",
  "/deliveries",
  "/express/customer/book-delivery",
  "/express/customer/book-ride",
  "/express/customer/history",
  "/express/customer/track",
  "/express/customer/wallet",
  "/express/rider/:path*",
  "/forget_password",
  "/google/callback",
  "/login",
  "/notifications",
  "/onboarding",
  "/orderpage",
  "/pricing",
  "/profile",
  "/set_password",
  "/sign_up",
  "/verify_code",
  "/wallet",
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...PRIVATE_PATHS.map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
      {
        // The service worker must always be fetched fresh so updates reach phones quickly.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
      {
        // The Google sign-in return page has a token in its URL while it loads:
        // never send it anywhere in a Referer header.
        source: "/auth/google",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
};

export default nextConfig;