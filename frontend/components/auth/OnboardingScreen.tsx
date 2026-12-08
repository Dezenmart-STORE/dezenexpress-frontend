"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import CeloWalletInput from "@/components/auth/CeloWalletInput";
import {
  onboardingApi,
  locationsApi,
  banksApi,
  getProvider,
  saveProvider,
  type CoverageArea,
  type Bank,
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

export default function OnboardingScreen() {
  const router = useRouter();
  const provider = getProvider();

  const [name, setName] = useState(provider?.name ?? "");
  const [phone, setPhone] = useState("");
  const [walletAddress, setWalletAddress] = useState("");

  const [banks, setBanks] = useState<Bank[]>([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [bankSearch, setBankSearch] = useState("");
  const [bankSearchOpen, setBankSearchOpen] = useState(false);
  const [verifyingBank, setVerifyingBank] = useState(false);
  const [bankVerified, setBankVerified] = useState(false);

  const [bankName, setBankName] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");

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
    const loadBanks = async () => {
      try {
        const res = await banksApi.list({
          sort: "name",
          order: "asc",
        });

        setBanks(res.data.banks);
      } catch (err) {
        console.error("Failed to load banks:", err);
        setBanks([]);
      } finally {
        setBanksLoading(false);
      }
    };

    loadBanks();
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
          setBanks(res.data.banks);
        }
      } catch (err) {
        console.error("Failed to load banks:", err);
        if (active) setBanks([]);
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
    if (!bankCode) {
      return setError("Please select your bank");
    }

    if (!/^\d{10}$/.test(bankAccountNumber)) {
      return setError("Please enter a valid 10-digit account number");
    }

    setVerifyingBank(true);
    setError(null);

    try {
      const res = await banksApi.resolve(bankCode, bankAccountNumber);

      setBankAccountName(res.data.accountName);
      setBankVerified(true);
    } catch (err: unknown) {
      setBankAccountName("");
      setBankVerified(false);
      setError(
        err instanceof Error ? err.message : "Could not verify bank account",
      );
    } finally {
      setVerifyingBank(false);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) return setError("Business name is required");
    if (!phone) return setError("Phone number is required");

    if (!bankCode || !bankName) return setError("Please select your bank");
    if (!/^\d{10}$/.test(bankAccountNumber)) {
      return setError("Please enter a valid 10-digit bank account number");
    }
    if (!bankVerified || !bankAccountName.trim()) {
      return setError("Please verify your bank account before continuing");
    }

    if (!coverageState) return setError("Please select a coverage state");

    setLoading(true);
    setError(null);

    try {
      const res = await onboardingApi.complete({
        name: name.trim(),
        phone,
        walletAddress: walletAddress.trim() || null,
        bankName,
        bankCode,
        bankAccountNumber,
        bankAccountName: bankAccountName.trim(),
        coverageAreas: [
          { state: coverageState, lgas: [], isStatewide },
        ] as CoverageArea[],
      });
      saveProvider(res.data.provider);
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to complete onboarding",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#1a1a1a] border border-[#222] rounded-2xl p-6 lg:p-8 flex flex-col gap-5">
        <div className="flex flex-col items-center text-center gap-2">
          {provider?.profileImage && (
            <img
              src={provider.profileImage}
              alt=""
              className="w-16 h-16 rounded-full object-cover border-2 border-[#ff2d2d]/30"
            />
          )}
          <h1 className="font-[var(--font-syne)] font-bold text-xl text-[#f0f0f0]">
            Welcome{provider?.name ? `, ${provider.name.split(" ")[0]}` : ""}!
          </h1>
          <p className="text-[13px] text-[#888]">
            Complete your logistics provider profile to get started
          </p>
        </div>

        {error && (
          <div className="px-3 py-2.5 bg-red-500/10 border border-red-500/30 rounded-lg text-[12px] text-red-400">
            {error}
          </div>
        )}

        <div>
          <p className="text-[11px] font-medium text-[#555] uppercase tracking-wider mb-1.5">
            Business / Provider Name
          </p>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. GIG Logistics"
            className="w-full bg-[#111] border border-[#2e2e2e] rounded-lg px-3 py-2.5 text-sm text-[#e0e0e0] focus:border-[#ff2d2d] focus:outline-none transition-colors"
          />
        </div>

        <div>
          <p className="text-[11px] font-medium text-[#555] uppercase tracking-wider mb-1.5">
            Phone Number
          </p>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+234 801 234 5678"
            className="w-full bg-[#111] border border-[#2e2e2e] rounded-lg px-3 py-2.5 text-sm text-[#e0e0e0] focus:border-[#ff2d2d] focus:outline-none transition-colors"
          />
        </div>

        <CeloWalletInput
          value={walletAddress}
          onChange={setWalletAddress}
          label="Wallet Address (Optional)"
        />

        {/* Bank Selection */}
        <div className="relative">
          <p className="text-[11px] font-medium text-[#555] uppercase tracking-wider mb-1.5">
            Bank Name
          </p>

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
            placeholder={
              banksLoading ? "Loading banks..." : "Search for your bank"
            }
            disabled={banksLoading && banks.length === 0}
            className="w-full bg-[#111] border border-[#2e2e2e] rounded-lg px-3 py-2.5 text-sm text-[#e0e0e0] focus:border-[#ff2d2d] focus:outline-none transition-colors"
          />

          {bankSearchOpen && (
            <div className="absolute z-20 mt-1 w-full max-h-48 overflow-y-auto bg-[#181818] border border-[#333] rounded-lg shadow-xl">
              {banksLoading ? (
                <p className="px-3 py-2 text-xs text-[#888]">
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
                <p className="px-3 py-2 text-xs text-[#888]">No banks found</p>
              )}
            </div>
          )}
        </div>

        {/* Account Number */}
        <div>
          <p className="text-[11px] font-medium text-[#555] uppercase tracking-wider mb-1.5">
            Bank Account Number
          </p>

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
            placeholder="Enter 10-digit account number"
            className="w-full bg-[#111] border border-[#2e2e2e] rounded-lg px-3 py-2.5 text-sm text-[#e0e0e0] focus:border-[#ff2d2d] focus:outline-none transition-colors"
          />

          <button
            type="button"
            onClick={handleVerifyBank}
            disabled={
              verifyingBank || !bankCode || !/^\d{10}$/.test(bankAccountNumber)
            }
            className="mt-2 px-4 py-2 bg-[#292929] text-white rounded-lg text-xs font-medium hover:bg-[#333] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {verifyingBank ? "Verifying..." : "Verify Account"}
          </button>
        </div>

        {/* Verified Account Name */}
        <div>
          <p className="text-[11px] font-medium text-[#555] uppercase tracking-wider mb-1.5">
            Bank Account Name
          </p>

          <input
            type="text"
            value={bankAccountName}
            readOnly
            placeholder="Verify your account to see the account name"
            className="w-full bg-[#111] border border-[#2e2e2e] rounded-lg px-3 py-2.5 text-sm text-[#e0e0e0] focus:outline-none"
          />

          {bankVerified && (
            <p className="text-xs text-green-500 mt-1">
              Account verified successfully
            </p>
          )}
        </div>

        <div>
          <p className="text-[11px] font-medium text-[#555] uppercase tracking-wider mb-1.5">
            Primary Coverage State
          </p>
          <select
            value={coverageState}
            onChange={(e) => setCoverageState(e.target.value)}
            className="w-full bg-[#111] border border-[#2e2e2e] rounded-lg px-3 py-2.5 text-sm text-[#e0e0e0] focus:border-[#ff2d2d] focus:outline-none transition-colors"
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

        <button
          onClick={handleSubmit}
          disabled={loading || verifyingBank || !bankVerified}
          className="w-full py-2.5 bg-[#ff2d2d] text-white rounded-xl text-[13px] font-semibold font-[var(--font-syne)] border-none cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Completing setup..." : "Complete Setup →"}
        </button>

        <p className="text-[10px] text-[#444] text-center">
          You can add more coverage areas later from your profile
        </p>
      </div>
    </div>
  );
}
