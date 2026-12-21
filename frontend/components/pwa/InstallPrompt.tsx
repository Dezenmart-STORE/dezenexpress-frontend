"use client";

import { useEffect, useState } from "react";
import { DownloadIcon } from "@/components/Icons";

// Chrome/Edge/Samsung Internet fire this when the app can be installed.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * "Install app" button.
 *  - Android / desktop Chrome: opens the browser's own install dialog.
 *  - iPhone / iPad: Safari has no install dialog, so we show the two-tap instructions.
 *  - Already installed (opened from the home screen): shows nothing.
 */
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [installed, setInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) {
      setInstalled(true);
      return;
    }

    const ua = navigator.userAgent;
    const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    setIsIos(/iPhone|iPad|iPod/.test(ua) || iPadOS);

    const onPrompt = (e: Event) => {
      e.preventDefault(); // keep the event so our own button can trigger it
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  const btn =
    "mx-auto flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[12px] font-medium text-white/70 transition-colors hover:border-[#ff3038]/50 hover:text-white cursor-pointer";

  if (deferred) {
    return (
      <div className="mt-8 flex justify-center">
        <button
          className={btn}
          onClick={async () => {
            await deferred.prompt();
            await deferred.userChoice;
            setDeferred(null);
          }}
        >
          <DownloadIcon size={14} color="currentColor" /> Install the app
        </button>
      </div>
    );
  }

  if (isIos) {
    return (
      <div className="mt-8 flex flex-col items-center gap-2">
        <button className={btn} onClick={() => setShowHelp((v) => !v)}>
          <DownloadIcon size={14} color="currentColor" /> Add to your home
          screen
        </button>
        {showHelp && (
          <p className="max-w-xs text-center text-[12px] leading-relaxed text-white/60">
            In Safari, tap the <strong className="text-white/80">Share</strong>{" "}
            button, then choose{" "}
            <strong className="text-white/80">Add to Home Screen</strong>.
          </p>
        )}
      </div>
    );
  }

  return null;
}
