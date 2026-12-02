"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { formatRupiah, formatTanggal } from "@/lib/format";

interface VoucherRow {
  id: string;
  kode: string;
  jenisDiskon: string;
  nilai: number;
  minPembelian: number;
  kuota: number;
  terpakai: number;
  berlakuDari: string;
  berlakuSampai: string;
  status: string;
  category?: { nama: string } | null;
}

export default function AdminVoucherPage() {
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    kode: "",
    jenisDiskon: "PERSENTASE",
    nilai: 10,
    minPembelian: 50000,
    kuota: 50,
    berlakuSampai: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10),
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/vouchers?admin=1", { cache: "no-store" });
    const data = await res.json();
    setVouchers(data.vouchers || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      setNotice(`Voucher ${data.voucher.kode} berhasil dibuat.`);
      setForm((prev) => ({ ...prev, kode: "" }));
      load();
    } else {
      setNotice(data.error || "Gagal membuat voucher.");
    }
  }

  async function toggleStatus(v: VoucherRow) {
    await fetch(`/api/vouchers/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: v.status === "AKTIF" ? "NONAKTIF" : "AKTIF" }),
    });
    load();
  }

  async function deleteVoucher(id: string) {
    await fetch(`/api/vouchers/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <AdminShell
      title="MANAJEMEN VOUCHER"
      subtitle="Buat kode promo persentase atau nominal tetap dan pantau kuota pemakaian voucher."
    >
      {notice && (
        <div className="rounded-[10px] bg-[#e2f6d5] text-[#163300] px-4 py-3 text-[14px] font-medium">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleCreate} className="lg:col-span-5 wise-card p-6 space-y-4">
          <h2 className="text-[19px] font-bold text-[#0e0f0c]">
            Buat Kode Voucher Baru
          </h2>
          <div>
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
              Kode Voucher
            </label>
            <input
              type="text"
              value={form.kode}
              onChange={(e) =>
                setForm({
                  ...form,
                  kode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                })
              }
              placeholder="Contoh: NGOPI20"
              className="wise-input uppercase"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                Jenis Diskon
              </label>
              <select
                value={form.jenisDiskon}
                onChange={(e) => setForm({ ...form, jenisDiskon: e.target.value })}
                className="wise-input"
              >
                <option value="PERSENTASE">Persentase (%)</option>
                <option value="NOMINAL">Nominal Tetap (Rp)</option>
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                Nilai Diskon
              </label>
              <input
                type="number"
                min={1}
                value={form.nilai}
                onChange={(e) => setForm({ ...form, nilai: Number(e.target.value) })}
                className="wise-input tabular-nums"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                Minimum Belanja (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={form.minPembelian}
                onChange={(e) =>
                  setForm({ ...form, minPembelian: Number(e.target.value) })
                }
                className="wise-input tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                Kuota Pemakaian
              </label>
              <input
                type="number"
                min={1}
                value={form.kuota}
                onChange={(e) => setForm({ ...form, kuota: Number(e.target.value) })}
                className="wise-input tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
              Berlaku Hingga
            </label>
            <input
              type="date"
              value={form.berlakuSampai}
              onChange={(e) => setForm({ ...form, berlakuSampai: e.target.value })}
              className="wise-input"
            />
          </div>
          <button type="submit" className="wise-btn wise-btn-lime w-full">
            Simpan Voucher Baru
          </button>
        </form>

        <section className="lg:col-span-7 wise-card overflow-x-auto">
          <table className="w-full text-left text-[14px] border-collapse tabular-nums">
            <thead>
              <tr className="bg-[#163300] text-[#ffffff]">
                <th className="p-3.5 font-semibold">Kode</th>
                <th className="p-3.5 font-semibold">Potongan</th>
                <th className="p-3.5 font-semibold">Pemakaian</th>
                <th className="p-3.5 font-semibold">Berlaku Hingga</th>
                <th className="p-3.5 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8ebe6] bg-[#ffffff]">
              {vouchers.map((v) => (
                <tr key={v.id}>
                  <td className="p-3.5">
                    <div className="font-bold text-[#0e0f0c]">{v.kode}</div>
                    <div className="text-[12px] text-[#6a6c6a]">
                      Min. {formatRupiah(v.minPembelian)} · {v.status}
                    </div>
                  </td>
                  <td className="p-3.5 font-semibold text-[#163300]">
                    {v.jenisDiskon === "PERSENTASE"
                      ? `${v.nilai}%`
                      : formatRupiah(v.nilai)}
                  </td>
                  <td className="p-3.5">
                    {v.terpakai} / {v.kuota}
                  </td>
                  <td className="p-3.5">{formatTanggal(v.berlakuSampai)}</td>
                  <td className="p-3.5 text-right space-x-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleStatus(v)}
                      className="wise-link text-[13px] cursor-pointer"
                    >
                      {v.status === "AKTIF" ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteVoucher(v.id)}
                      className="text-[#cb272f] font-semibold text-[13px] underline underline-offset-[3px] cursor-pointer"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </AdminShell>
  );
}
