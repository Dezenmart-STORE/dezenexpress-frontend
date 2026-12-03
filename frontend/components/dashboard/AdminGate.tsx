"use client";

import Link from "next/link";
import { ReactNode } from "react";
import { useIsAdmin } from "@/lib/hooks/useIsAdmin";
import { ShieldIcon } from "@/components/Icons";

/** Renders its children only for approved admin emails. */
export default function AdminGate({ children }: { children: ReactNode }) {
  const isAdmin = useIsAdmin();

  if (isAdmin === null) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-[#ff2d2d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-sm w-full bg-[#1a1a1a] border border-[#222] rounded-2xl p-8 flex flex-col items-center gap-4 text-center">
          <ShieldIcon size={36} color="#2a2a2a" />
          <h2 className="font-[var(--font-syne)] font-bold text-lg text-[#f0f0f0]">
            Admin access only
          </h2>
          <p className="text-[13px] text-[#777]">
            This page is only available to approved admin accounts.
          </p>
          <Link
            href="/dashboard"
            className="mt-2 px-5 py-2.5 bg-[#ff2d2d] text-white rounded-xl text-[13px] font-semibold no-underline hover:opacity-90"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
