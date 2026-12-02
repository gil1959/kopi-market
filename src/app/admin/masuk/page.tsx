"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminMasukPage() {
  const router = useRouter();
  const [email, setEmail] = useState("owner@titipkopi.id");
  const [password, setPassword] = useState("AdminKopi2026!");
  const [otpCode, setOtpCode] = useState("");
  const [requires2fa, setRequires2fa] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          otpCode: requires2fa ? otpCode : undefined,
        }),
      });
      const data = await res.json();
      if (data.requires2fa) {
        setRequires2fa(true);
        return;
      }
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal masuk ke portal admin.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function quickDemoAdmin(demoAdminEmail: string) {
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoAdminEmail }),
      });
      if (res.ok) {
        router.push("/admin");
        router.refresh();
      } else {
        const data = await res.json();
        setErrorMsg(data.error || "Gagal masuk mode demo.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745] flex flex-col justify-between">
      <header className="border-b border-[#e8ebe6] px-5 md:px-10 h-[64px] flex items-center justify-between">
        <Link href="/" className="wise-link text-[14px]">
          Kembali ke Toko Titip Kopi
        </Link>
        <span className="px-3 py-1 rounded-full bg-[#e2f6d5] text-[#163300] text-[12px] font-semibold">
          Portal Khusus Pengelola
        </span>
      </header>

      <main className="mx-auto w-full max-w-[960px] px-5 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 wise-card p-7 md:p-9 space-y-6">
          <div className="space-y-1.5">
            <h1 className="wise-display text-[36px] md:text-[46px] text-[#0e0f0c]">
              PORTAL ADMIN
            </h1>
            <p className="text-[14px] text-[#6a6c6a]">
              Masuk dengan kredensial pengelola atau pilih peran demo di samping.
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
                Email Pengelola
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="wise-input"
                required
              />
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
                Kata Sandi Admin
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="wise-input"
                required
              />
            </div>

            {requires2fa && (
              <div>
                <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
                  Kode Verifikasi 2FA (Demo: 202601)
                </label>
                <input
                  type="text"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="wise-input tabular-nums"
                  required
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="wise-btn wise-btn-forest w-full py-3.5 text-[15px]"
            >
              {busy ? "Memeriksa Kredensial..." : "Masuk ke Dashboard Admin"}
            </button>
          </form>
        </section>

        <aside className="lg:col-span-5 wise-dark-card p-7 space-y-5">
          <h2 className="text-[22px] font-bold text-[#9fe870]">
            Akses Admin Demo Satu Klik
          </h2>
          <p className="text-[14px] text-[#ffffff]/85 leading-[1.5]">
            Pilih salah satu peran di bawah ini untuk langsung menguji panel pengelola sesuai hak akses RBAC.
          </p>

          <div className="space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => quickDemoAdmin("owner@titipkopi.id")}
              className="w-full text-left rounded-[10px] bg-[#9fe870] text-[#163300] p-4 hover:bg-[#8ce05a] cursor-pointer transition-colors"
            >
              <div className="text-[16px] font-bold">Super Admin (Pemilik)</div>
              <div className="text-[13px] opacity-85 mt-0.5">
                Akses penuh semua modul, pengaturan sistem, dan manajemen admin
              </div>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => quickDemoAdmin("produk@titipkopi.id")}
              className="w-full text-left rounded-[10px] bg-[#054d28] text-[#ffffff] p-4 hover:bg-[#0b4c72] cursor-pointer transition-colors"
            >
              <div className="text-[16px] font-bold">Admin Produk</div>
              <div className="text-[13px] text-[#ffffff]/80 mt-0.5">
                Kelola produk, varian, kategori, stok, voucher, dan laporan
              </div>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => quickDemoAdmin("pesanan@titipkopi.id")}
              className="w-full text-left rounded-[10px] bg-[#054d28] text-[#ffffff] p-4 hover:bg-[#0b4c72] cursor-pointer transition-colors"
            >
              <div className="text-[16px] font-bold">Admin Pesanan</div>
              <div className="text-[13px] text-[#ffffff]/80 mt-0.5">
                Kelola 11 status pesanan, format pemesanan outlet, dan ulasan
              </div>
            </button>
          </div>
        </aside>
      </main>

      <footer className="border-t border-[#e8ebe6] px-5 md:px-10 py-4 text-[13px] text-[#6a6c6a] flex justify-between">
        <span>Titip Kopi Nusantara · Panel Pengelola Tunggal</span>
        <Link href="/masuk" className="wise-link">
          Login Pelanggan
        </Link>
      </footer>
    </div>
  );
}
