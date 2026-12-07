"use client";

import { useEffect } from "react";

/** Registers the service worker (production only, so local development never serves stale files). */
export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // Not fatal: the site still works as a normal website.
      });
  }, []);
  return null;
}
