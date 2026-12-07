import type { Metadata, Viewport } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/lib/ThemeContext";
import { CurrencyProvider } from "@/lib/CurrencyContext";
import PwaRegister from "@/components/pwa/PwaRegister";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "DezenExpress",
  description: "Logistics management dashboard",
  applicationName: "DezenExpress",
  // iPhone: name under the home-screen icon, and opens full-screen without Safari's bars
  appleWebApp: {
    capable: true,
    title: "DezenExpress",
    statusBarStyle: "black",
  },
};

// Colours the phone's status bar / browser toolbar to match the app
export const viewport: Viewport = {
  themeColor: "#0b0b0d",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${roboto.variable} antialiased`}>
        <PwaRegister />
        <ThemeProvider>
          <CurrencyProvider>{children}</CurrencyProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
