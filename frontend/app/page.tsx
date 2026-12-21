import type { Metadata } from "next";
import SplashScreen from "@/components/landing/SplashScreen";
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/site";

export const metadata: Metadata = {
  // "absolute" skips the "| DezenExpress" suffix, since the title already has the name
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_NG",
    url: "/",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

// Tells Google the site's name and logo (used for the name shown above your result)
const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icons/icon-512.png`,
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: "Dezen Express",
    url: SITE_URL,
  },
];

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        // Static data from constants above; "<" is escaped as a precaution.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <SplashScreen />
    </>
  );
}
