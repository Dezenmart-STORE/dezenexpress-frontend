"use client";

import { useEffect, useState } from "react";
import { getProvider } from "@/lib/api";

// Emails allowed to see the admin screen, comma separated, set in .env.local and Vercel:
//   NEXT_PUBLIC_ADMIN_EMAILS=you@company.com,partner@company.com
// IMPORTANT: this only decides what the UI shows. The value ships in the browser
// bundle, and anyone can call the API directly, so the backend must also reject
// non-admin accounts on every admin endpoint.
const ALLOWED = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function isAdminEmail(email?: string | null): boolean {
  return !!email && ALLOWED.includes(email.trim().toLowerCase());
}

/** null while we read the saved session (client only), then true / false. */
export function useIsAdmin(): boolean | null {
  const [admin, setAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    setAdmin(isAdminEmail(getProvider()?.email));
  }, []);
  return admin;
}
