import type { Metadata } from "next";
import CustomerHome from "@/components/express/customer/CustomerHome";
import { SITE_NAME } from "@/lib/site";

const description =
  "Choose a verified rider, pay by bank transfer and follow every step of your ride or delivery. Pickup and delivery with DezenExpress.";

export const metadata: Metadata = {
  title: "Book a Ride or Send a Package",
  description,
  alternates: { canonical: "/express/customer" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_NG",
    url: "/express/customer",
    title: "Book a Ride or Send a Package | DezenExpress",
    description,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Book a Ride or Send a Package | DezenExpress",
    description,
    images: ["/twitter-image.png"],
  },
};

export default function Page() {
  return <CustomerHome />;
}
