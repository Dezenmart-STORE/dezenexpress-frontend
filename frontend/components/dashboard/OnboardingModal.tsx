"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useLogout } from "@/lib/hooks/useAuth";
import {
  onboardingApi,
  locationsApi,
  banksApi,
  saveProvider,
  type CoverageArea,
  type OnboardingPayload,
} from "@/lib/api";

const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
];

interface Props {
  providerName?: string;
  providerImage?: string;
  onComplete: () => void;
  /** Hide the modal without losing what was typed. Omit to make setup mandatory. */
  onDismiss?: () => void;
  /** The modal stays mounted while hidden, so the form keeps its state. */
  open?: boolean;
}

export default function OnboardingModal({
  providerName,
  providerImage,
  onComplete,
  onDismiss,
  open = true,
}: Props) {
  const logout = useLogout();
  const [step, setStep] = useState<1 | 2>(1);

  // Escape = "finish later"
  useEffect(() => {
    if (!open || !onDismiss) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onDismiss]);

  const [name, setName] = useState(providerName ?? "");
  const [phone, setPhone] = useState("");
  const [walletAddress, setWalletAddress] = useState("");

  // Bank details
  const [bankName, setBankName] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");

  const [banks, setBanks] = useState<{ code: string; name: string }[]>([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [bankSearch, setBankSearch] = useState("");
  const [bankSearchOpen, setBankSearchOpen] = useState(false);

  const [verifyingBank, setVerifyingBank] = useState(false);
  const [bankVerified, setBankVerified] = useState(false);

  // Coverage
  const [coverageState, setCoverageState] = useState("");
  const [isStatewide, setIsStatewide] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [states, setStates] = useState<string[]>([]);

  useEffect(() => {
    locationsApi
      .getStates()
      .then((res) => setStates(res.data.states))
      .catch(() => setStates(NIGERIAN_STATES));
  }, []);

  useEffect(() => {
    let active = true;

    const timeout = setTimeout(async () => {
      setBanksLoading(true);

      try {
        const res = await banksApi.list({
          search: bankSearch.trim(),
          sort: "name",
          order: "asc",
        });

        if (active) {
          setBanks(res.data.banks ?? []);
        }
      } catch (err) {
        console.error("Could not load banks:", err);

        if (active) {
          setBanks([]);
          setError("Could not load banks. Please try again.");
        }
      } finally {
        if (active) setBanksLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [bankSearch]);

  const handleVerifyBank = async () => {
    setError(null);
    setBankAccountName("");
    setBankVerified(false);

    if (!bankCode) {
      return setError("Please select your bank.");
    }

    if (!/^\d{10}$/.test(bankAccountNumber)) {
      return setError("Please enter a valid 10-digit account number.");
    }

    setVerifyingBank(true);

    try {
      const res = await banksApi.resolve(bankCode, bankAccountNumber);
      const accountName = res.data.accountName;

      if (!accountName) {
        throw new Error("Unable to retrieve the account holder's name.");
      }

      setBankAccountName(accountName);
      setBankVerified(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify this bank account. Please check your details.",
      );
    } finally {
      setVerifyingBank(false);
    }
  };

  const handleNext = () => {
    setError(null);

    if (!name.trim()) return setError("Business name is required");
    if (!phone.trim()) return setError("Phone number is required");

    if (!bankName.trim()) return setError("Please select your bank.");

    if (!/^\d{10}$/.test(bankAccountNumber)) {
      return setError("Bank account number must contain exactly 10 digits");
    }

    if (!bankVerified || !bankAccountName.trim()) {
      return setError("Please verify your bank account before continuing.");
    }

    setStep(2);
  };

  const handleSubmit = async () => {
    if (!bankVerified || !bankAccountName.trim()) {
      setStep(1);
      return setError(
        "Please verify your bank account before completing setup.",
      );
    }

    if (!coverageState) {
      return setError("Please select a coverage state");
    }

    setLoading(true);
    setError(null);

    const payload: OnboardingPayload = {
      name: name.trim(),
      phone: phone.trim(),
      walletAddress: walletAddress.trim() || null,
      bankName: bankName.trim(),
      bankCode: bankCode.trim(),
      bankAccountNumber: bankAccountNumber.trim(),
      bankAccountName: bankAccountName.trim(),
      coverageAreas: [
        { state: coverageState, lgas: [], isStatewide },
      ] as CoverageArea[],
    };

    try {
      const res = await onboardingApi.complete(payload);

      saveProvider(res.data.provider);
      onComplete();
    } catch (err: unknown) {
      console.error("Onboarding error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to complete setup. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full bg-[#111] border border-[#2e2e2e] rounded-lg px-3 py-2.5 text-sm text-[#e0e0e0] focus:border-[#ff2d2d] focus:outline-none transition-colors";

  const labelClass =
    "text-[11px] font-medium text-[#555] uppercase tracking-wider mb-1.5 block";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Complete your provider profile"
      className={`fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 ${open ? "" : "hidden"}`}
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#1a1a1a] border border-[#222] rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="relative bg-[#141414] border-b border-[#222] px-6 py-5 flex flex-col items-center gap-3 text-center">
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close and finish later"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border-none bg-transparent text-[16px] text-[#666] cursor-pointer transition-colors hover:bg-white/5 hover:text-white"
            >
              ✕
            </button>
          )}
          {providerImage ? (
            <img
              src={providerImage}
              alt=""
              className="w-14 h-14 rounded-full object-cover border-2 border-[#ff2d2d]/30"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#ff2d2d]/20 border-2 border-[#ff2d2d]/30 flex items-center justify-center text-xl font-bold text-[#ff2d2d]">
              {providerName?.[0]?.toUpperCase() ?? "👤"}
            </div>
          )}

          <div>
            <h2 className="font-[var(--font-syne)] font-bold text-[17px] text-[#f0f0f0]">
              Welcome{providerName ? `, ${providerName.split(" ")[0]}` : ""}!
            </h2>
            <p className="text-[12px] text-[#888] mt-0.5">
              Complete your logistics provider profile to get started
            </p>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-2">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border transition-all
                    ${
                      step === s
                        ? "bg-[#ff2d2d] border-[#ff2d2d] text-white"
                        : step > s
                          ? "bg-green-500/20 border-green-500 text-green-400"
                          : "bg-transparent border-[#333] text-[#555]"
                    }`}
                >
                  {step > s ? "✓" : s}
                </div>

                <span className="text-[11px] text-[#555]">
                  {s === 1 ? "Details & Bank" : "Coverage"}
                </span>

                {s < 2 && <div className="w-6 h-px bg-[#2a2a2a]" />}
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 flex flex-col gap-4">
          {error && (
            <div className="px-3 py-2.5 bg-red-500/10 border border-red-500/30 rounded-lg text-[12px] text-red-400">
              {error}
            </div>
          )}

          {/* STEP 1: DETAILS AND BANK */}
          {step === 1 && (
            <>
              <div>
                <label className={labelClass}>Business Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. GIG Logistics"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 801 234 5678"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Wallet Address</label>
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder="0xAbCdEf1234567890..."
                  className={inputClass}
                />
                <p className="text-[10px] text-[#666] mt-1">
                  Optional: Add your Celo wallet address to receive payments.
                </p>
              </div>

              <div className="border-t border-[#2a2a2a] pt-4">
                <h3 className="text-[13px] font-semibold text-[#e0e0e0] mb-1">
                  Bank Account Details
                </h3>
                <p className="text-[10px] text-[#666] mb-4">
                  Enter the bank account where you want to receive payouts.
                </p>

                <div className="flex flex-col gap-3">
                  <div className="relative">
                    <label className={labelClass}>Select Bank</label>

                    <input
                      type="text"
                      value={bankSearch}
                      onChange={(e) => {
                        setBankSearch(e.target.value);
                        setBankSearchOpen(true);
                        setBankCode("");
                        setBankName("");
                        setBankAccountName("");
                        setBankVerified(false);
                      }}
                      onFocus={() => setBankSearchOpen(true)}
                      placeholder="Search for your bank"
                      className={inputClass}
                      autoComplete="off"
                    />

                    {bankSearchOpen && (
                      <>
                        <button
                          type="button"
                          aria-label="Close bank results"
                          className="fixed inset-0 z-10 cursor-default"
                          onClick={() => setBankSearchOpen(false)}
                        />

                        <div className="absolute z-20 mt-1 w-full max-h-48 overflow-y-auto bg-[#181818] border border-[#333] rounded-lg shadow-xl">
                          {banksLoading ? (
                            <p className="px-3 py-3 text-xs text-[#888]">
                              Searching banks...
                            </p>
                          ) : banks.length > 0 ? (
                            banks.map((bank) => (
                              <button
                                key={bank.code}
                                type="button"
                                onClick={() => {
                                  setBankCode(bank.code);
                                  setBankName(bank.name);
                                  setBankSearch(bank.name);
                                  setBankSearchOpen(false);
                                  setBankAccountName("");
                                  setBankVerified(false);
                                }}
                                className="w-full text-left px-3 py-2.5 text-sm text-[#ddd] hover:bg-[#292929] transition-colors"
                              >
                                {bank.name}
                              </button>
                            ))
                          ) : (
                            <p className="px-3 py-3 text-xs text-[#888]">
                              No banks found
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Account Number</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      value={bankAccountNumber}
                      onChange={(e) => {
                        setBankAccountNumber(
                          e.target.value.replace(/\D/g, "").slice(0, 10),
                        );
                        setBankAccountName("");
                        setBankVerified(false);
                      }}
                      placeholder="0123456789"
                      className={inputClass}
                    />
                    <p className="text-[10px] text-[#666] mt-1">
                      Enter your 10-digit Nigerian bank account number.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleVerifyBank}
                      disabled={
                        verifyingBank ||
                        !bankCode ||
                        bankAccountNumber.length !== 10
                      }
                      className="w-full py-2.5 bg-[#222] border border-[#333] text-[#e0e0e0] rounded-lg text-[12px] font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {verifyingBank
                        ? "Verifying Account..."
                        : "Verify Account"}
                    </button>

                    {bankVerified && (
                      <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                        <p className="text-[10px] text-green-400 mb-1">
                          Verified Account Name
                        </p>

                        <p className="text-sm font-semibold text-green-400">
                          {bankAccountName}
                        </p>

                        <p className="text-[10px] text-green-400 mt-1">
                          Account verified successfully
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={handleNext}
                disabled={!bankVerified}
                className="w-full py-2.5 bg-[#ff2d2d] text-white rounded-xl text-[13px] font-semibold font-[var(--font-syne)] border-none cursor-pointer hover:opacity-90 transition-opacity mt-1 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Continue →
              </button>
            </>
          )}

          {/* STEP 2: COVERAGE */}
          {step === 2 && (
            <>
              <div>
                <label className={labelClass}>Primary Coverage State</label>
                <select
                  value={coverageState}
                  onChange={(e) => setCoverageState(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select a state</option>
                  {states.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isStatewide}
                  onChange={(e) => setIsStatewide(e.target.checked)}
                  className="accent-[#ff2d2d]"
                />
                <span className="text-[12px] text-[#aaa]">
                  Cover entire state (statewide)
                </span>
              </label>

              <p className="text-[10px] text-[#555]">
                You can add more states and LGAs from your Profile page after
                setup.
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setStep(1);
                    setError(null);
                  }}
                  className="flex-1 py-2.5 bg-transparent border border-[#2a2a2a] text-[#666] rounded-xl text-[13px] cursor-pointer hover:border-[#444] hover:text-[#aaa] transition-all"
                >
                  ← Back
                </button>

                <button
                  onClick={handleSubmit}
                  disabled={loading || !coverageState}
                  className="flex-1 py-2.5 bg-[#ff2d2d] text-white rounded-xl text-[13px] font-semibold font-[var(--font-syne)] border-none cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {loading ? "Setting up..." : "Complete Setup"}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Exits: leave without being stuck in the form */}
        <div className="flex items-center justify-between gap-3 border-t border-[#222] bg-[#141414] px-6 py-3.5 text-[12px]">
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              className="cursor-pointer border-none bg-transparent p-0 text-[#aaa] transition-colors hover:text-white"
            >
              I'll finish later
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-4">
            <Link
              href="/?choose=1"
              className="text-[#777] no-underline transition-colors hover:text-white"
            >
              Back to home
            </Link>
            <button
              type="button"
              onClick={logout}
              className="cursor-pointer border-none bg-transparent p-0 text-red-400 transition-colors hover:text-red-300"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
