"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

// Pages that only finish a redirect (no form to fill in) don't need navigation.
const NO_NAV = ["/google/callback", "/auth/google", "/auth/logistics/google"];

export default function AuthLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const showNav = !NO_NAV.some((p) => pathname.startsWith(p));

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#111",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      {showNav && (
        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5">
          {/* /?choose=1 skips the intro animation and shows the three role cards */}
          <Link
            href="/?choose=1"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#aaa] no-underline transition-colors hover:text-white"
          >
            <span aria-hidden="true">←</span> Back to home
          </Link>
          <nav className="flex items-center gap-4 text-[12px]">
            <Link
              href="/express/customer/book-ride"
              className="text-[#777] no-underline transition-colors hover:text-white"
            >
              Book a ride
            </Link>
            <Link
              href="/express/rider/auth"
              className="hidden text-[#777] no-underline transition-colors hover:text-white sm:inline"
            >
              Rider sign in
            </Link>
          </nav>
        </header>
      )}

      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        {children}
      </main>
    </div>
  );
}
