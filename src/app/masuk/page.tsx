"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";

function MasukForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextUrl = sp.get("next") || "/katalog";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Email atau kata sandi salah.");
        return;
      }
      router.push(nextUrl);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function demoLogin(demoEmail: string) {
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoEmail }),
      });
      if (res.ok) {
        router.push(nextUrl);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1200px] px-5 md:px-6 py-14 flex justify-center">
      <div className="w-full max-w-[500px] wise-card p-7 md:p-10 space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="wise-display text-[36px] md:text-[44px] text-[#0e0f0c]">
            MASUK AKUN
          </h1>
          <p className="text-[15px] text-[#6a6c6a]">
            Kelola keranjang tersimpan, pesanan, dan notifikasi outlet Anda.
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
              Alamat Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="budi@contoh.id"
              className="wise-input"
              required
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-[14px] font-semibold text-[#0e0f0c]">
                Kata Sandi
              </label>
              <Link href="/lupa-sandi" className="wise-link text-[13px]">
                Lupa kata sandi?
              </Link>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="wise-input"
              required
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="wise-btn wise-btn-lime w-full py-3.5 text-[15px]"
          >
            {busy ? "Memeriksa..." : "Masuk Pelanggan"}
          </button>
        </form>

        <div className="border-t border-[#0e0f0c]/10 pt-5 space-y-3">
          <div className="text-[14px] font-bold text-[#0e0f0c]">
            Akses Cepat Pelanggan Demo (Satu Klik)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => demoLogin("budi@contoh.id")}
              className="wise-btn wise-btn-outline text-[13px] py-2.5 px-4"
            >
              Budi Santoso (Demo)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => demoLogin("siti@contoh.id")}
              className="wise-btn wise-btn-outline text-[13px] py-2.5 px-4"
            >
              Siti Rahmawati (Demo)
            </button>
          </div>
        </div>

        <div className="border-t border-[#0e0f0c]/10 pt-4 flex flex-wrap justify-between gap-2 text-[14px]">
          <span>
            Belum punya akun?{" "}
            <Link href="/daftar" className="wise-link">
              Daftar sekarang
            </Link>
          </span>
          <Link href="/admin/masuk" className="wise-link">
            Portal Admin
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function MasukPage() {
  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <Suspense fallback={<div className="py-16 text-center">Memuat...</div>}>
        <MasukForm />
      </Suspense>
      <EditorialFooter />
    </div>
  );
}
