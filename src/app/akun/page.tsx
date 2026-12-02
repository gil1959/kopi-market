"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";
import { formatWaktuLengkap } from "@/lib/format";

interface SavedOutlet {
  id: string;
  label: string;
  outlet: string;
  catatan: string;
}

interface NotifItem {
  id: string;
  judul: string;
  isi: string;
  statusBaca: boolean;
  orderNumber: string | null;
  createdAt: string;
}

export default function AkunPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [noHp, setNoHp] = useState("");
  const [addresses, setAddresses] = useState<SavedOutlet[]>([]);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [newOutlet, setNewOutlet] = useState({ label: "", outlet: "", catatan: "" });
  const [notice, setNotice] = useState("");

  async function loadAll() {
    setLoading(true);
    const meRes = await fetch("/api/auth/me", { cache: "no-store" });
    const meData = await meRes.json();
    if (!meData.user) {
      router.push("/masuk?next=/akun");
      return;
    }
    setNama(meData.user.nama);
    setEmail(meData.user.email);
    setNoHp(meData.user.noHp);
    try {
      const parsed = JSON.parse(meData.user.alamatJson || "[]");
      setAddresses(Array.isArray(parsed) ? parsed : []);
    } catch {
      setAddresses([]);
    }

    const notifRes = await fetch("/api/notifications", { cache: "no-store" });
    const notifData = await notifRes.json();
    setNotifications(notifData.notifications || []);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveProfile(nextAddresses?: SavedOutlet[]) {
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nama,
        noHp,
        addresses: nextAddresses ?? addresses,
      }),
    });
    if (res.ok) {
      setNotice("Perubahan profil dan daftar outlet tersimpan berhasil disimpan.");
      loadAll();
    }
  }

  async function addOutlet(e: React.FormEvent) {
    e.preventDefault();
    if (!newOutlet.label.trim() || !newOutlet.outlet.trim()) return;
    const next = [
      ...addresses,
      {
        id: `out_${Date.now()}`,
        label: newOutlet.label.trim(),
        outlet: newOutlet.outlet.trim(),
        catatan: newOutlet.catatan.trim(),
      },
    ];
    setNewOutlet({ label: "", outlet: "", catatan: "" });
    await saveProfile(next);
  }

  async function removeOutlet(id: string) {
    const next = addresses.filter((a) => a.id !== id);
    await saveProfile(next);
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    loadAll();
  }

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <main className="mx-auto max-w-[1200px] px-5 md:px-6 pt-10 space-y-8">
        <div className="wise-dark-card p-7 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="wise-display text-[38px] md:text-[56px] text-[#9fe870]">
            PROFIL AKUN
          </h1>
          <div className="text-[15px] text-[#ffffff]/90">
            Kelola data diri, daftar outlet favorit, dan pusat notifikasi pesanan Anda.
          </div>
        </div>

        {notice && (
          <div className="rounded-[10px] bg-[#e2f6d5] text-[#163300] px-4 py-3 text-[14px] font-medium">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="wise-card p-10 text-center">Memuat profil akun...</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 space-y-6">
              <section className="wise-card p-6 space-y-4">
                <h2 className="text-[20px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                  Informasi Pelanggan
                </h2>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="wise-input"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="wise-input opacity-65"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Nomor Telepon
                  </label>
                  <input
                    type="tel"
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    className="wise-input"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => saveProfile()}
                  className="wise-btn wise-btn-lime"
                >
                  Simpan Perubahan Profil
                </button>
              </section>

              <section className="wise-card p-6 space-y-4">
                <h2 className="text-[20px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                  Daftar Outlet Tujuan Tersimpan
                </h2>

                {addresses.length === 0 ? (
                  <p className="text-[14px] text-[#6a6c6a]">
                    Belum ada outlet tersimpan.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {addresses.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/10 p-4 flex items-start justify-between gap-3"
                      >
                        <div>
                          <div className="text-[15px] font-bold text-[#0e0f0c]">
                            {a.label}
                          </div>
                          <div className="text-[14px] text-[#454745]">{a.outlet}</div>
                          {a.catatan && (
                            <div className="text-[12px] text-[#6a6c6a] mt-1">
                              {a.catatan}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeOutlet(a.id)}
                          className="wise-link text-[13px] cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={addOutlet}
                  className="border-t border-[#0e0f0c]/10 pt-4 space-y-3"
                >
                  <div className="text-[15px] font-bold text-[#0e0f0c]">
                    Tambah Outlet Baru
                  </div>
                  <input
                    type="text"
                    value={newOutlet.label}
                    onChange={(e) =>
                      setNewOutlet({ ...newOutlet, label: e.target.value })
                    }
                    placeholder="Label (misal: Kantor Menteng)"
                    className="wise-input"
                    required
                  />
                  <input
                    type="text"
                    value={newOutlet.outlet}
                    onChange={(e) =>
                      setNewOutlet({ ...newOutlet, outlet: e.target.value })
                    }
                    placeholder="Nama Outlet Tujuan Lengkap"
                    className="wise-input"
                    required
                  />
                  <input
                    type="text"
                    value={newOutlet.catatan}
                    onChange={(e) =>
                      setNewOutlet({ ...newOutlet, catatan: e.target.value })
                    }
                    placeholder="Catatan penitipan (opsional)"
                    className="wise-input"
                  />
                  <button type="submit" className="wise-btn wise-btn-outline text-[14px]">
                    Simpan Outlet Baru
                  </button>
                </form>
              </section>
            </div>

            <section className="lg:col-span-6 wise-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-[#0e0f0c]/10 pb-3">
                <h2 className="text-[20px] font-bold text-[#0e0f0c]">
                  Pusat Notifikasi Pesanan
                </h2>
                <button
                  type="button"
                  onClick={markAllRead}
                  className="wise-link text-[13px] cursor-pointer"
                >
                  Tandai Semua Dibaca
                </button>
              </div>

              {notifications.length === 0 ? (
                <p className="text-[14px] text-[#6a6c6a]">Belum ada notifikasi baru.</p>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/8 p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[15px] font-bold text-[#0e0f0c]">
                            {n.judul}
                          </span>
                          {!n.statusBaca && (
                            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-[5px] bg-[#9fe870] text-[#163300]">
                              Baru
                            </span>
                          )}
                        </div>
                        <span className="text-[12px] text-[#6a6c6a] tabular-nums">
                          {formatWaktuLengkap(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-[14px] text-[#454745] leading-[1.45]">{n.isi}</p>
                      {n.orderNumber && (
                        <Link
                          href={`/pesanan/${n.orderNumber}`}
                          className="inline-block wise-link text-[13px]"
                        >
                          Buka Pesanan {n.orderNumber}
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      <EditorialFooter />
    </div>
  );
}
