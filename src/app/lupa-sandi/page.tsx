"use client";

import Link from "next/link";
import { useState } from "react";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";

export default function LupaSandiPage() {
  const [step, setStep] = useState<"request" | "confirm" | "done">("request");
  const [email, setEmail] = useState("budi@contoh.id");
  const [demoOtp, setDemoOtp] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal meminta kode OTP.");
        return;
      }
      setDemoOtp(data.demoOtp || "");
      setOtpCode(data.demoOtp || "");
      setStep("confirm");
    } finally {
      setBusy(false);
    }
  }

  async function confirmReset(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", email, otpCode, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mengatur ulang kata sandi.");
        return;
      }
      setStep("done");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <main className="mx-auto max-w-[1200px] px-5 md:px-6 py-14 flex justify-center">
        <div className="w-full max-w-[500px] wise-card p-8 space-y-6">
          <h1 className="wise-display text-[34px] text-[#0e0f0c]">
            ATUR ULANG SANDI
          </h1>

          {errorMsg && (
            <div className="rounded-[10px] border border-[#cb272f] bg-[#ffffff] px-4 py-3 text-[14px] text-[#cb272f]">
              {errorMsg}
            </div>
          )}

          {step === "request" && (
            <form onSubmit={requestOtp} className="space-y-4">
              <div>
                <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
                  Email Terdaftar
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="wise-input"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="wise-btn wise-btn-lime w-full"
              >
                Kirim Kode OTP Reset (Mode Demo)
              </button>
            </form>
          )}

          {step === "confirm" && (
            <form onSubmit={confirmReset} className="space-y-4">
              {demoOtp && (
                <div className="rounded-[10px] bg-[#e2f6d5] text-[#163300] p-3.5 text-[14px]">
                  Kode OTP simulasi untuk demo:{" "}
                  <strong className="tabular-nums">{demoOtp}</strong>
                </div>
              )}
              <div>
                <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
                  Kode OTP
                </label>
                <input
                  type="text"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="wise-input tabular-nums"
                  required
                />
              </div>
              <div>
                <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
                  Kata Sandi Baru
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={6}
                  className="wise-input"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="wise-btn wise-btn-lime w-full"
              >
                Simpan Kata Sandi Baru
              </button>
            </form>
          )}

          {step === "done" && (
            <div className="space-y-4">
              <p className="text-[15px] text-[#0e0f0c]">
                Kata sandi Anda berhasil diperbarui. Silakan masuk menggunakan kata sandi baru.
              </p>
              <Link href="/masuk" className="wise-btn wise-btn-lime">
                Menuju Halaman Masuk
              </Link>
            </div>
          )}
        </div>
      </main>
      <EditorialFooter />
    </div>
  );
}
