"use client";

import { useState, useEffect, useCallback, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import {
  expressBookingApi,
  expressRiderPublicApi,
  AvailableRider,
} from "@/lib/express/api";
import { useCustomerProfile } from "@/lib/hooks/useCustomerProfile";
import RiderCard from "../shared/RiderCard";
import RoutePicker from "../shared/RoutePicker";
import { Place, toBookingAddress } from "@/lib/express/geo";
import {
  AlertTriangleIcon,
  RefreshIcon,
  FileTextIcon,
  PackageIcon,
  BoxIcon,
} from "@/components/Icons";

type Step = "package" | "people" | "rider";
type Size = "small" | "medium" | "large";

const PACKAGE_SIZES: {
  value: Size;
  label: string;
  desc: string;
  Icon: ComponentType<{ size?: number; color?: string }>;
}[] = [
  {
    value: "small",
    label: "Small",
    desc: "Documents, phone, small items",
    Icon: FileTextIcon,
  },
  {
    value: "medium",
    label: "Medium",
    desc: "Shoes, clothes, small box",
    Icon: PackageIcon,
  },
  {
    value: "large",
    label: "Large",
    desc: "Large box, appliance",
    Icon: BoxIcon,
  },
];

const inputCls =
  "w-full bg-[#1a1a1a] border border-[#222] rounded-xl px-4 py-3 text-[13px] text-[#e0e0e0] focus:border-[#ff2d2d] focus:outline-none placeholder:text-[#444]";
const labelCls =
  "text-[11px] text-[#aaa] font-medium uppercase tracking-wider mb-1.5";

export default function BookDelivery() {
  const router = useRouter();
  const profile = useCustomerProfile();

  const [step, setStep] = useState<Step>("package");
  const [pickupPlace, setPickupPlace] = useState<Place>({ address: "" });
  const [dropPlace, setDropPlace] = useState<Place>({ address: "" });
  const [distanceKm, setDistanceKm] = useState<number | null>(null);

  const pickup = pickupPlace.address;
  const destination = dropPlace.address;

  const [packageSize, setPackageSize] = useState<Size | "">("");
  const [description, setDescription] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [fareAmount, setFareAmount] = useState("");
  const [notes, setNotes] = useState("");

  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");

  const [riders, setRiders] = useState<AvailableRider[]>([]);
  const [ridersLoading, setRidersLoading] = useState(false);
  const [ridersError, setRidersError] = useState<string | null>(null);
  const [selectedRider, setSelectedRider] = useState<AvailableRider | null>(
    null,
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSenderName((v) => v || profile.name || "");
    setSenderPhone((v) => v || profile.phoneNumber || "");
  }, [profile]);

  const loadRiders = useCallback(async () => {
    setRidersLoading(true);
    setRidersError(null);

    try {
      const res = await expressRiderPublicApi.getAvailable({ limit: 50 });
      const list = res.data?.riders ?? [];
      setRiders(list);

      // Clear a selection if the rider is no longer available.
      setSelectedRider((current) =>
        current && list.some((r) => r.id === current.id) ? current : null,
      );
    } catch (err) {
      setRidersError(
        err instanceof Error ? err.message : "Could not load available riders",
      );
    } finally {
      setRidersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (step === "rider") loadRiders();
  }, [step, loadRiders]);

  const validatePackage = () => {
    if (!pickup.trim() || !destination.trim())
      return (setError("Enter the pickup and delivery addresses"), false);

    if (!packageSize) return (setError("Choose a package size"), false);

    if (!description.trim())
      return (setError("Describe what you're sending"), false);

    const fare = Number(fareAmount);
    if (!fareAmount || Number.isNaN(fare) || fare <= 0)
      return (setError("Enter a valid fare amount"), false);

    if (
      weightKg &&
      (!Number.isFinite(Number(weightKg)) || Number(weightKg) <= 0)
    )
      return (setError("Weight must be a positive number"), false);

    setError(null);
    return true;
  };

  const validatePeople = () => {
    if (!senderPhone.trim())
      return (setError("Enter your phone number"), false);

    if (!recipientName.trim())
      return (setError("Enter the recipient's name"), false);

    if (!recipientPhone.trim())
      return (setError("Enter the recipient's phone"), false);

    if (recipientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail))
      return (
        setError("Enter a valid recipient email or leave it blank"),
        false
      );

    setError(null);
    return true;
  };

  const handleBooking = async () => {
    if (!validatePeople() || !selectedRider || !packageSize) return;

    setLoading(true);
    setError(null);

    try {
      const res = await expressBookingApi.bookDelivery({
        requestedRiderId: selectedRider.id,
        customerName: senderName.trim() || undefined,
        customerPhone: senderPhone.trim(),
        pickupAddress: toBookingAddress(pickupPlace),
        dropoffAddress: toBookingAddress(dropPlace),
        distanceKm: distanceKm ?? undefined,
        fareAmount: Number(fareAmount),
        package: {
          description: description.trim(),
          sizeCategory: packageSize,
          weightKg: weightKg ? Number(weightKg) : undefined,
        },
        recipientName: recipientName.trim(),
        recipientPhone: recipientPhone.trim(),
        recipientEmail: recipientEmail.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      const ref = res.data?.bookingRef;
      if (!ref) throw new Error("Booking failed — no reference returned");

      // Payment is intentionally NOT started here.
      // The customer pays after the rider confirms, on the tracking page.
      router.push(`/express/customer/track?booking=${encodeURIComponent(ref)}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create delivery booking",
      );
      setLoading(false);
    }
  };

  const stepOrder: Step[] = ["package", "people", "rider"];
  const stepLabels = ["Package", "People", "Rider"];

  return (
    <div className="flex-1 overflow-y-auto px-4 lg:px-7 py-4 lg:py-6 flex flex-col gap-5">
      <div>
        <h1 className="font-[var(--font-syne)] font-bold text-xl lg:text-[26px] text-[#f0f0f0]">
          Send a Package
        </h1>
        <p className="text-[12px] text-[#555]">
          Choose a rider. Once they confirm, you can pay by bank transfer.
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        {stepOrder.map((s, i) => {
          const done = i < stepOrder.indexOf(step);
          const active = s === step;

          return (
            <div key={s} className="flex items-center gap-1.5 shrink-0">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border
                ${done ? "bg-green-500/20 border-green-500/40 text-green-400" : active ? "bg-[#ff2d2d] border-[#ff2d2d] text-white" : "bg-[#111] border-[#2a2a2a] text-[#555]"}`}
              >
                {done ? "✓" : i + 1}
              </div>
              <span
                className={`text-[11px] ${active ? "text-[#e0e0e0]" : "text-[#444]"}`}
              >
                {stepLabels[i]}
              </span>
              {i < 2 && <div className="w-4 h-px bg-[#2a2a2a] shrink-0" />}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-[12px] text-red-400">
          <AlertTriangleIcon size={13} color="currentColor" />
          {error}
        </div>
      )}

      {/* Step 1: package and route */}
      {step === "package" && (
        <div className="flex flex-col gap-4">
          <RoutePicker
            pickup={pickupPlace}
            dropoff={dropPlace}
            onPickupChange={setPickupPlace}
            onDropoffChange={setDropPlace}
            onDistanceChange={setDistanceKm}
            mapClassName="h-44"
          />

          <div>
            <p className={labelCls}>Package size</p>
            <div className="grid grid-cols-3 gap-2">
              {PACKAGE_SIZES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setPackageSize(s.value)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-xl border text-center cursor-pointer transition-all
                    ${packageSize === s.value ? "border-[#ff2d2d] bg-[#ff2d2d]/5" : "border-[#222] bg-[#1a1a1a] hover:border-[#333]"}`}
                >
                  <s.Icon
                    size={24}
                    color={packageSize === s.value ? "#ff2d2d" : "#888"}
                  />
                  <p className="text-[12px] font-semibold text-[#e0e0e0]">
                    {s.label}
                  </p>
                  <p className="text-[10px] text-[#555]">{s.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={labelCls}>What are you sending?</p>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Signed contract documents"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className={labelCls}>Weight in kg (optional)</p>
              <input
                type="number"
                min={0}
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <p className={labelCls}>Fare (₦)</p>
              <input
                type="number"
                min={1}
                value={fareAmount}
                onChange={(e) => setFareAmount(e.target.value)}
                placeholder="e.g. 3500"
                className={inputCls}
              />
            </div>
          </div>

          <p className="text-[10px] text-[#444] -mt-2">
            You set the fare. Your selected rider sees it when reviewing your
            request, and you pay after they confirm.
          </p>

          <div>
            <p className={labelCls}>Notes for the rider (optional)</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className={`${inputCls} resize-none`}
              placeholder="e.g. Call the recipient on arrival"
            />
          </div>

          <button
            onClick={() => {
              if (validatePackage()) setStep("people");
            }}
            className="w-full py-3 bg-[#ff2d2d] text-white rounded-xl text-[14px] font-semibold font-[var(--font-syne)] border-none cursor-pointer hover:opacity-90"
          >
            Continue →
          </button>
        </div>
      )}

      {/* Step 2: sender and recipient */}
      {step === "people" && (
        <div className="flex flex-col gap-4">
          <div className="bg-[#1a1a1a] border border-[#222] rounded-2xl p-4 flex flex-col gap-3">
            <p className="text-[12px] font-semibold text-[#aaa]">
              Sender (you)
            </p>
            <input
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Your full name"
              className={inputCls}
            />
            <input
              type="tel"
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="Your phone (+2348012345678)"
              className={inputCls}
            />
            {profile.email && (
              <p className="text-[10px] text-[#444]">
                Receipts and the completion code go to {profile.email}.
              </p>
            )}
          </div>

          <div className="bg-[#1a1a1a] border border-[#222] rounded-2xl p-4 flex flex-col gap-3">
            <p className="text-[12px] font-semibold text-[#aaa]">Recipient</p>
            <input
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Recipient full name"
              className={inputCls}
            />
            <input
              type="tel"
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              placeholder="Recipient phone"
              className={inputCls}
            />
            <input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="Recipient email (optional)"
              className={inputCls}
            />
            <p className="text-[10px] text-[#444]">
              If you add the recipient's email, the completion code is sent to
              them too.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep("package")}
              className="flex-1 py-2.5 bg-transparent border border-[#222] text-[#666] rounded-xl text-[13px] cursor-pointer hover:border-[#333]"
            >
              ← Back
            </button>
            <button
              onClick={() => {
                if (validatePeople()) setStep("rider");
              }}
              className="flex-[2] py-2.5 bg-[#ff2d2d] text-white rounded-xl text-[13px] font-semibold font-[var(--font-syne)] border-none cursor-pointer hover:opacity-90"
            >
              Choose a rider →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: choose rider and create booking */}
      {step === "rider" && (
        <div className="flex flex-col gap-4">
          <div className="bg-[#1a1a1a] border border-[#222] rounded-xl px-4 py-3 flex flex-col gap-1 text-[12px] text-[#aaa]">
            <span className="truncate">● {pickup}</span>
            <span className="truncate">⌖ {destination}</span>
            <span className="text-[#e0e0e0] font-medium">
              Package: {packageSize} · {description}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[12px] text-[#555]">
              {ridersLoading
                ? "Looking for riders…"
                : `${riders.length} rider${riders.length !== 1 ? "s" : ""} online`}
            </p>
            <button
              onClick={loadRiders}
              disabled={ridersLoading}
              className="p-2 bg-[#1a1a1a] border border-[#222] rounded-xl cursor-pointer hover:border-[#333] disabled:opacity-40"
              aria-label="Refresh riders"
            >
              <RefreshIcon size={14} color="#555" />
            </button>
          </div>

          {ridersError && (
            <div className="flex items-center gap-2 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-[12px] text-red-400">
              <AlertTriangleIcon size={13} color="currentColor" />
              {ridersError}
            </div>
          )}

          {ridersLoading && riders.length === 0 ? (
            <div className="flex justify-center py-10">
              <div className="w-8 h-8 border-2 border-[#ff2d2d] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : riders.length === 0 && !ridersError ? (
            <p className="text-[12px] text-[#555] text-center py-10">
              No riders are online right now. Tap refresh in a moment.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {riders.map((r) => (
                <RiderCard
                  key={r.id}
                  rider={r}
                  selected={selectedRider?.id === r.id}
                  onSelect={() =>
                    setSelectedRider(selectedRider?.id === r.id ? null : r)
                  }
                  showActions={false}
                />
              ))}
            </div>
          )}

          <p className="text-[10px] text-[#444]">
            The selected rider must confirm your delivery before you can pay.
            You won't be charged while waiting for their response.
          </p>

          <div className="flex gap-3">
            <button
              onClick={() => setStep("people")}
              className="flex-1 py-2.5 bg-transparent border border-[#222] text-[#666] rounded-xl text-[13px] cursor-pointer hover:border-[#333]"
            >
              ← Back
            </button>
            <button
              onClick={handleBooking}
              disabled={!selectedRider || loading}
              className="flex-[2] py-2.5 bg-[#ff2d2d] text-white rounded-xl text-[13px] font-semibold font-[var(--font-syne)] border-none cursor-pointer hover:opacity-90 disabled:opacity-30"
            >
              {loading
                ? "Creating booking..."
                : `Request ${selectedRider?.name.split(" ")[0] ?? "rider"} →`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
