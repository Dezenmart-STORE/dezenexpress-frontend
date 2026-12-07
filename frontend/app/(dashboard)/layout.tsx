"use client";

import { ReactNode, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/dashboard/Sidebar";
import { SidebarProvider } from "@/components/dashboard/SidebarContext";
import OnboardingModal from "@/components/dashboard/OnboardingModal";
import BottomNav from "@/components/dashboard/BottomNav";
import { getProvider, getToken, clearToken } from "@/lib/api";

export default function DashboardGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  // null while we check the session, then true / false
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  // The modal can be closed for now; a reminder banner then lets them reopen it.
  const [modalOpen, setModalOpen] = useState(true);
  const [providerName, setProviderName] = useState<string | undefined>();
  const [providerImage, setProviderImage] = useState<string | undefined>();

  useEffect(() => {
    const check = () => {
      if (!getToken()) {
        // Signed out, or the Back button brought back a cached dashboard page.
        // Never show dashboard screens or the onboarding modal in that state.
        // clearToken() also removes a leftover cookie, so the route proxy
        // can't bounce us straight back here.
        clearToken();
        setShowOnboarding(false);
        setAuthed(false);
        router.replace("/login");
        return;
      }
      setAuthed(true);
      // Onboarding is only for a SIGNED-IN provider who hasn't finished their details.
      const provider = getProvider();
      if (!provider || !provider.phone) {
        setProviderName(provider?.name);
        setProviderImage(provider?.profileImage);
        setShowOnboarding(true);
      }
    };

    check();

    // The Back/Forward buttons can restore a page from the browser's cache
    // without running our code again.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) check();
    };
    // Signing out in another tab.
    const onStorage = () => check();

    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("storage", onStorage);
    };
  }, [router]);

  if (authed !== true) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#ff2d2d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex lg:h-screen bg-[#0f0f0f] text-[#e0e0e0] lg:overflow-hidden font-[var(--font-dm)]">
        {/* Sidebar — desktop only */}
        <Sidebar />

        {/* Main content — add pb-16 on mobile for bottom nav */}
        <div className="flex-1 flex flex-col lg:overflow-hidden min-w-0 pb-16 lg:pb-0">
          {showOnboarding && !modalOpen && (
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2.5">
              <p className="text-[12px] text-amber-300">
                Your provider profile isn't finished yet.
              </p>
              <button
                onClick={() => setModalOpen(true)}
                className="shrink-0 cursor-pointer rounded-lg border-none bg-amber-500/20 px-3 py-1.5 text-[12px] font-semibold text-amber-200 transition-colors hover:bg-amber-500/30"
              >
                Continue setup
              </button>
            </div>
          )}
          {children}
        </div>
      </div>

      {/* Bottom nav — mobile only */}
      <BottomNav />

      {/* Onboarding modal */}
      {showOnboarding && (
        <OnboardingModal
          providerName={providerName}
          providerImage={providerImage}
          open={modalOpen}
          onDismiss={() => setModalOpen(false)}
          onComplete={() => setShowOnboarding(false)}
        />
      )}
    </SidebarProvider>
  );
}
