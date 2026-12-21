"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { expressBookingApi, Booking, ApiError } from "@/lib/express/api";
import {
  getCustomerToken,
  getCustomerUser,
  startGoogleSignIn,
  setReturnTo,
} from "@/lib/express/customerAuth";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import {
  CarIcon,
  PackageIcon,
  ShieldCheckIcon,
  BadgeCheckIcon,
  RouteIcon,
  MotorbikeIcon,
  TruckIcon,
} from "@/components/Icons";

const FINISHED = ["completed", "cancelled"];

type Tone = "amber" | "blue" | "green" | "red";

const TONE: Record<Tone, string> = {
  amber: "bg-amber-500/15 text-amber-400",
  blue: "bg-blue-500/15 text-blue-400",
  green: "bg-green-500/15 text-green-400",
  red: "bg-red-500/15 text-red-400",
};

/** Plain-language status for a booking, and whether the customer still has to pay. */
function statusInfo(b: Booking): {
  label: string;
  tone: Tone;
  needsPayment: boolean;
} {
  const isRide = b.type === "ride";
  const paid = b.paymentStatus === "paid";
  switch (b.status) {
    case "pending":
      if (isRide)
        return {
          label: "Waiting for your rider",
          tone: "amber",
          needsPayment: false,
        };
      return paid
        ? { label: "Finding a rider", tone: "amber", needsPayment: false }
        : { label: "Awaiting payment", tone: "amber", needsPayment: true };
    case "rider_accepted":
      return paid
        ? { label: "Rider confirmed", tone: "blue", needsPayment: false }
        : {
            label: "Rider confirmed · pay to continue",
            tone: "amber",
            needsPayment: true,
          };
    case "accepted":
      return { label: "Rider on the way", tone: "blue", needsPayment: false };
    case "arrived_at_pickup":
      return { label: "Rider at pickup", tone: "blue", needsPayment: false };
    case "in_progress":
      return {
        label: isRide ? "Trip in progress" : "On the way",
        tone: "blue",
        needsPayment: false,
      };
    case "arrived_at_dropoff":
      return {
        label: "Arrived at drop-off",
        tone: "blue",
        needsPayment: false,
      };
    case "completed":
      return { label: "Completed", tone: "green", needsPayment: false };
    case "cancelled":
      return { label: "Cancelled", tone: "red", needsPayment: false };
    default:
      return {
        label: b.status.replace(/_/g, " "),
        tone: "amber",
        needsPayment: false,
      };
  }
}

function formatNGN(n: number) {
  return `₦${Number(n).toLocaleString("en-NG")}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

const HOW_IT_WORKS = [
  ["Book", "Enter your route and fare. For rides, pick an online rider."],
  [
    "Rider confirms",
    "Rides go to the rider you chose. If they decline, pick another.",
  ],
  [
    "Pay by bank transfer",
    "Send the exact fare to a one-time account we give you.",
  ],
  ["Track", "Follow status updates as your rider moves."],
  [
    "Share the code",
    "Give the 6-digit code to your rider at the end to finish the trip.",
  ],
];

const TRUST = [
  {
    Icon: ShieldCheckIcon,
    title: "Money is held safely",
    text: "We hold your payment until the trip is complete.",
  },
  {
    Icon: BadgeCheckIcon,
    title: "Verified riders",
    text: "Every rider is approved before taking trips.",
  },
  {
    Icon: RouteIcon,
    title: "Live status",
    text: "See every step from confirmation to drop-off.",
  },
];

export default function CustomerHome() {
  // null = still checking, then true / false
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [firstName, setFirstName] = useState("");
  // null = loading
  const [bookings, setBookings] = useState<Booking[] | null>(null);

  useEffect(() => {
    const token = getCustomerToken();
    setSignedIn(!!token);
    setFirstName((getCustomerUser()?.name ?? "").trim().split(" ")[0] ?? "");
    if (!token) return;

    let cancelled = false;
    expressBookingApi
      .listOrders(1, 6)
      .then((res) => {
        if (!cancelled) setBookings(res.data?.bookings ?? []);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) setSignedIn(false);
        setBookings([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const active = bookings?.find((b) => !FINISHED.includes(b.status));
  const recent = (bookings ?? []).filter((b) => b !== active).slice(0, 3);
  const activeInfo = active ? statusInfo(active) : null;

  return (
    <div className="flex-1 overflow-y-auto px-4 lg:px-7 py-5 lg:py-7 flex flex-col gap-6 max-w-5xl w-full mx-auto">
      {/* Greeting */}
      <div>
        <p className="text-[11px] font-extrabold text-[#ff2d2d] tracking-widest mb-1.5">
          DEZENEXPRESS
        </p>
        <h1 className="font-[var(--font-syne)] font-black text-[26px] lg:text-[34px] text-[#f0f0f0] leading-tight">
          {signedIn && firstName ? `Hi, ${firstName} 👋` : "Where to today?"}
        </h1>
        <p className="text-[13px] text-[#666] mt-1">
          Book a ride or send a package. Pay by bank transfer.
        </p>
      </div>

      {/* Signed-out: one clear next step */}
      {signedIn === false && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#222] bg-[#1a1a1a] p-4">
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-[#e0e0e0]">
              Sign in to book and track your trips
            </p>
            <p className="text-[11px] text-[#666]">
              One Google sign-in. Your trips and receipts stay in one place.
            </p>
          </div>
          <button
            onClick={() => {
              setReturnTo("/express/customer/book-ride");
              startGoogleSignIn();
            }}
            className="shrink-0 cursor-pointer rounded-xl border-none bg-white px-4 py-2.5 text-[12px] font-bold text-[#1a1a1a] transition-opacity hover:opacity-90"
          >
            Sign in
          </button>
        </div>
      )}

      {/* Signed-in: pick up where you left off */}
      {signedIn && bookings === null && (
        <div className="h-[104px] animate-pulse rounded-2xl border border-[#222] bg-[#1a1a1a]" />
      )}
      {active && activeInfo && (
        <Link
          href={`/express/customer/track?booking=${encodeURIComponent(active.bookingRef)}`}
          className="block rounded-2xl border border-[#ff2d2d]/30 bg-gradient-to-br from-[#ff2d2d]/10 to-[#141414] p-4 no-underline transition-colors hover:border-[#ff2d2d]/50"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#ff2d2d]">
              Your trip in progress
            </p>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${TONE[activeInfo.tone]}`}
            >
              {activeInfo.label}
            </span>
          </div>
          <p className="mt-2 truncate text-[14px] font-medium text-[#e0e0e0]">
            {active.pickupAddress?.address}{" "}
            <span className="text-[#555]">→</span>{" "}
            {active.dropoffAddress?.address}
          </p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[12px] capitalize text-[#777]">
              {active.type} · {formatNGN(active.fareAmount)}
            </span>
            <span className="text-[12px] font-semibold text-[#ff2d2d]">
              {activeInfo.needsPayment ? "Pay now →" : "Track →"}
            </span>
          </div>
        </Link>
      )}

      {/* Primary actions */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link
          href="/express/customer/book-ride"
          className="group flex flex-col gap-2 rounded-2xl border border-[#ff2d2d]/25 bg-gradient-to-br from-[#ff2d2d]/10 to-[#141414] p-5 no-underline transition-all hover:-translate-y-0.5 hover:border-[#ff2d2d]/50"
        >
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ff2d2d]/15 text-[#ff2d2d]"
          >
            <CarIcon size={26} color="currentColor" />
          </span>
          <p className="font-[var(--font-syne)] text-[18px] font-bold text-[#f0f0f0]">
            Book a ride
          </p>
          <p className="text-[12px] leading-relaxed text-[#777]">
            Choose an online rider. They confirm, you pay, and you go.
          </p>
          <span className="mt-1 text-[13px] font-semibold text-[#ff2d2d]">
            Book now{" "}
            <span className="inline-block transition-transform group-hover:translate-x-1">
              →
            </span>
          </span>
        </Link>
        <Link
          href="/express/customer/book-delivery"
          className="group flex flex-col gap-2 rounded-2xl border border-blue-500/25 bg-gradient-to-br from-blue-500/10 to-[#141414] p-5 no-underline transition-all hover:-translate-y-0.5 hover:border-blue-500/50"
        >
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400"
          >
            <PackageIcon size={26} color="currentColor" />
          </span>
          <p className="font-[var(--font-syne)] text-[18px] font-bold text-[#f0f0f0]">
            Send a package
          </p>
          <p className="text-[12px] leading-relaxed text-[#777]">
            Pickup and delivery for documents, parcels and small items.
          </p>
          <span className="mt-1 text-[13px] font-semibold text-blue-400">
            Send now{" "}
            <span className="inline-block transition-transform group-hover:translate-x-1">
              →
            </span>
          </span>
        </Link>
      </div>

      {/* Recent trips: rebook in one tap */}
      {recent.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#555]">
              Recent trips
            </p>
            <Link
              href="/express/customer/history"
              className="text-[12px] text-[#ff2d2d] no-underline hover:underline"
            >
              See all
            </Link>
          </div>
          <div className="divide-y divide-[#1e1e1e] overflow-hidden rounded-2xl border border-[#222] bg-[#1a1a1a]">
            {recent.map((b) => {
              const info = statusInfo(b);
              return (
                <div key={b.id} className="flex items-center gap-3 px-4 py-3">
                  <span aria-hidden="true" className="shrink-0 text-[#888]">
                    {b.type === "ride" ? (
                      <CarIcon size={20} color="currentColor" />
                    ) : (
                      <PackageIcon size={20} color="currentColor" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] text-[#e0e0e0]">
                      {b.pickupAddress?.address} → {b.dropoffAddress?.address}
                    </p>
                    <p className="text-[11px] text-[#666]">
                      {formatDate(b.createdAt)} · {formatNGN(b.fareAmount)}
                    </p>
                  </div>
                  <span
                    className={`hidden rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline ${TONE[info.tone]}`}
                  >
                    {info.label}
                  </span>
                  <Link
                    href={
                      b.type === "ride"
                        ? "/express/customer/book-ride"
                        : "/express/customer/book-delivery"
                    }
                    className="shrink-0 rounded-lg border border-[#2a2a2a] px-2.5 py-1 text-[11px] font-semibold text-[#aaa] no-underline transition-colors hover:border-[#444]"
                  >
                    Book again
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Why trust us */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {TRUST.map((t) => (
          <div
            key={t.title}
            className="flex items-start gap-3 rounded-2xl border border-[#222] bg-[#1a1a1a] p-4"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ff2d2d]/10 text-[#ff2d2d]"
            >
              <t.Icon size={18} color="currentColor" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-[#e0e0e0]">
                {t.title}
              </p>
              <p className="text-[11px] leading-relaxed text-[#666]">
                {t.text}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* How it works: tucked away until wanted */}
      <details className="group rounded-2xl border border-[#222] bg-[#1a1a1a]">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-[13px] font-semibold text-[#e0e0e0] [&::-webkit-details-marker]:hidden">
          How it works
          <span
            className="text-[#666] transition-transform group-open:rotate-180"
            aria-hidden="true"
          >
            ⌄
          </span>
        </summary>
        <ol className="divide-y divide-[#1e1e1e] border-t border-[#1e1e1e]">
          {HOW_IT_WORKS.map(([title, desc], i) => (
            <li key={title} className="flex items-start gap-4 px-5 py-3.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#ff2d2d]/30 bg-[#ff2d2d]/10 text-[11px] font-bold text-[#ff2d2d]">
                {i + 1}
              </span>
              <div>
                <p className="text-[13px] font-semibold text-[#e0e0e0]">
                  {title}
                </p>
                <p className="text-[11px] text-[#666]">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </details>

      {/* Other roles: present, but quiet */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link
          href="/express/rider/auth"
          className="flex items-center gap-3 rounded-2xl border border-[#222] bg-[#1a1a1a] p-4 no-underline transition-colors hover:border-[#333]"
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#222] text-[#aaa]"
          >
            <MotorbikeIcon size={22} color="currentColor" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-[#e0e0e0]">
              Ride with DezenExpress
            </p>
            <p className="text-[11px] text-[#666]">
              Earn on every trip, withdraw to your bank.
            </p>
          </div>
          <span className="text-[#555]" aria-hidden="true">
            →
          </span>
        </Link>
        <Link
          href="/login"
          className="flex items-center gap-3 rounded-2xl border border-[#222] bg-[#1a1a1a] p-4 no-underline transition-colors hover:border-[#333]"
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#222] text-[#aaa]"
          >
            <TruckIcon size={22} color="currentColor" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-[#e0e0e0]">
              Logistics provider?
            </p>
            <p className="text-[11px] text-[#666]">
              Sign in to your provider dashboard.
            </p>
          </div>
          <span className="text-[#555]" aria-hidden="true">
            →
          </span>
        </Link>
      </div>

      <InstallPrompt />
    </div>
  );
}
