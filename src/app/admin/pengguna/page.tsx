"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { ROLE_LABELS } from "@/lib/constants";
import { formatRupiah, formatTanggal } from "@/lib/format";

interface ManagedUser {
  id: string;
  nama: string;
  email: string;
  noHp: string;
  role: string;
  status: string;
  twoFactorEnabled: boolean;
  createdAt: string;
  orderCount: number;
  totalSpend: number;
}

export default function AdminPenggunaPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [newAdmin, setNewAdmin] = useState({
    nama: "",
    email: "",
    noHp: "081200009999",
    password: "",
    role: "ADMIN_PESANAN",
    twoFactorEnabled: false,
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/users", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users || []);
    } else {
      const data = await res.json();
      setErrorMsg(data.error || "Tidak memiliki akses manajemen pengguna.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleStatus(u: ManagedUser) {
    setErrorMsg("");
    const next = u.status === "AKTIF" ? "BLOKIR" : "AKTIF";
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal mengubah status akun.");
      return;
    }
    setNotice(`Status akun ${u.nama} diperbarui menjadi ${next}.`);
    load();
  }

  async function toggle2FA(u: ManagedUser) {
    await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ twoFactorEnabled: !u.twoFactorEnabled }),
    });
    setNotice(`Pengaturan 2FA untuk ${u.nama} diperbarui.`);
    load();
  }

  async function createAdmin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAdmin),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal menambah akun admin.");
      return;
    }
    setNotice(`Akun ${data.user.nama} (${ROLE_LABELS[data.user.role]}) berhasil ditambahkan.`);
    setNewAdmin({
      nama: "",
      email: "",
      noHp: "081200009999",
      password: "",
      role: "ADMIN_PESANAN",
      twoFactorEnabled: false,
    });
    load();
  }

  const customers = users.filter((u) => u.role === "CUSTOMER");
  const admins = users.filter((u) => u.role !== "CUSTOMER");

  return (
    <AdminShell
      title="MANAJEMEN PENGGUNA DAN ADMIN"
      subtitle="Pantau riwayat transaksi pelanggan, aktifkan atau blokir akun, serta kelola subrole pengelola."
    >
      {notice && (
        <div className="rounded-[10px] bg-[#e2f6d5] text-[#163300] px-4 py-3 text-[14px] font-medium">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-[10px] border border-[#cb272f] bg-[#ffffff] px-4 py-3 text-[14px] font-medium text-[#cb272f]">
          {errorMsg}
        </div>
      )}

      <section className="wise-card overflow-x-auto">
        <div className="p-5 font-bold text-[18px] text-[#0e0f0c]">
          Daftar Pelanggan Terdaftar ({customers.length})
        </div>
        <table className="w-full text-left text-[14px] border-collapse tabular-nums">
          <thead>
            <tr className="bg-[#163300] text-[#ffffff]">
              <th className="p-3.5 font-semibold">Pelanggan</th>
              <th className="p-3.5 font-semibold">Kontak</th>
              <th className="p-3.5 font-semibold">Pesanan</th>
              <th className="p-3.5 font-semibold">Total Belanja</th>
              <th className="p-3.5 font-semibold">Status</th>
              <th className="p-3.5 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8ebe6] bg-[#ffffff]">
            {customers.map((u) => (
              <tr key={u.id}>
                <td className="p-3.5">
                  <div className="font-semibold text-[#0e0f0c]">{u.nama}</div>
                  <div className="text-[12px] text-[#6a6c6a]">
                    Bergabung {formatTanggal(u.createdAt)}
                  </div>
                </td>
                <td className="p-3.5">
                  <div>{u.email}</div>
                  <div className="text-[12px] text-[#6a6c6a]">{u.noHp}</div>
                </td>
                <td className="p-3.5">{u.orderCount} pesanan</td>
                <td className="p-3.5 font-semibold text-[#163300]">
                  {formatRupiah(u.totalSpend)}
                </td>
                <td className="p-3.5">
                  <span
                    className={`px-2.5 py-1 text-[12px] font-semibold rounded-[6px] ${
                      u.status === "AKTIF"
                        ? "bg-[#e2f6d5] text-[#163300]"
                        : "bg-[#cb272f]/12 text-[#cb272f]"
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleStatus(u)}
                    className="wise-link text-[13px] cursor-pointer"
                  >
                    {u.status === "AKTIF" ? "Blokir Akun" : "Aktifkan Akun"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 wise-card overflow-x-auto">
          <div className="p-5 font-bold text-[18px] text-[#0e0f0c]">
            Akun Pengelola Admin ({admins.length})
          </div>
          <table className="w-full text-left text-[14px] border-collapse">
            <thead>
              <tr className="bg-[#163300] text-[#ffffff]">
                <th className="p-3.5 font-semibold">Nama dan Email</th>
                <th className="p-3.5 font-semibold">Peran</th>
                <th className="p-3.5 font-semibold">2FA</th>
                <th className="p-3.5 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8ebe6] bg-[#ffffff]">
              {admins.map((a) => (
                <tr key={a.id}>
                  <td className="p-3.5">
                    <div className="font-semibold text-[#0e0f0c]">{a.nama}</div>
                    <div className="text-[12px] text-[#6a6c6a]">{a.email}</div>
                  </td>
                  <td className="p-3.5">{ROLE_LABELS[a.role] || a.role}</td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => toggle2FA(a)}
                      className="wise-link text-[13px] cursor-pointer"
                    >
                      {a.twoFactorEnabled ? "Aktif" : "Nonaktif"}
                    </button>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleStatus(a)}
                      className="wise-link text-[13px] cursor-pointer"
                    >
                      {a.status === "AKTIF" ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <form onSubmit={createAdmin} className="lg:col-span-5 wise-card p-6 space-y-4">
          <h2 className="text-[19px] font-bold text-[#0e0f0c]">
            Tambah Akun Admin Baru
          </h2>
          <div>
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              value={newAdmin.nama}
              onChange={(e) => setNewAdmin({ ...newAdmin, nama: e.target.value })}
              className="wise-input"
              required
            />
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
              Email Pengelola
            </label>
            <input
              type="email"
              value={newAdmin.email}
              onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
              className="wise-input"
              required
            />
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
              Kata Sandi Awal
            </label>
            <input
              type="password"
              value={newAdmin.password}
              onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
              minLength={6}
              className="wise-input"
              required
            />
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
              Subrole Hak Akses
            </label>
            <select
              value={newAdmin.role}
              onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}
              className="wise-input"
            >
              <option value="ADMIN_PESANAN">Admin Pesanan</option>
              <option value="ADMIN_PRODUK">Admin Produk</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>
          <label className="inline-flex items-center gap-2 text-[14px] cursor-pointer">
            <input
              type="checkbox"
              checked={newAdmin.twoFactorEnabled}
              onChange={(e) =>
                setNewAdmin({ ...newAdmin, twoFactorEnabled: e.target.checked })
              }
            />
            Wajibkan verifikasi 2FA saat login
          </label>
          <button type="submit" className="wise-btn wise-btn-lime w-full">
            Tambah Pengelola
          </button>
        </form>
      </div>
    </AdminShell>
  );
}
