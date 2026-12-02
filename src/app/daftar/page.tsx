"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";

export default function DaftarPage() {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [noHp, setNoHp] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, email, noHp, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mendaftarkan akun.");
        return;
      }
      router.push("/katalog");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <main className="mx-auto max-w-[1200px] px-5 md:px-6 py-14 flex justify-center">
        <div className="w-full max-w-[500px] wise-card p-7 md:p-10 space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="wise-display text-[36px] md:text-[44px] text-[#0e0f0c]">
              DAFTAR AKUN
            </h1>
            <p className="text-[15px] text-[#6a6c6a]">
              Buat akun pelanggan untuk mulai menitip kopi pilihan Nusantara.
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-[10px] border border-[#cb272f] bg-[#ffffff] px-4 py-3 text-[14px] font-medium text-[#cb272f]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Larasati Putri"
                className="wise-input"
                required
              />
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
                Alamat Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="laras@contoh.id"
                className="wise-input"
                required
              />
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
                Nomor Telepon / WhatsApp
              </label>
              <input
                type="tel"
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                placeholder="081234567890"
                className="wise-input"
                required
              />
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
                Kata Sandi
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="wise-input"
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="wise-btn wise-btn-lime w-full py-3.5 text-[15px]"
            >
              {busy ? "Mendaftarkan..." : "Buat Akun Pelanggan"}
            </button>
          </form>

          <div className="border-t border-[#0e0f0c]/10 pt-4 text-[14px] text-center">
            Sudah memiliki akun?{" "}
            <Link href="/masuk" className="wise-link">
              Masuk di sini
            </Link>
          </div>
        </div>
      </main>
      <EditorialFooter />
    </div>
  );
}
