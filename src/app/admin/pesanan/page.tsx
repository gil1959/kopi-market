"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import {
  ORDER_STATUS_LIST,
  ORDER_STATUS_META,
  PAYMENT_METHODS,
} from "@/lib/constants";
import { formatRupiah, formatWaktuLengkap } from "@/lib/format";

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  namaPemesan: string;
  outletTujuan: string;
  catatanPesanan: string;
  status: string;
  total: number;
  createdAt: string;
  user: { nama: string; email: string };
  payments: Array<{ metode: string; status: string }>;
  items: Array<{ id: string; productName: string; qty: number }>;
}

export default function AdminPesananPage() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [status, setStatus] = useState("semua");
  const [metode, setMetode] = useState("semua");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);

  const buildQuery = useCallback(() => {
    const p = new URLSearchParams({ scope: "admin" });
    if (status !== "semua") p.set("status", status);
    if (metode !== "semua") p.set("metode", metode);
    if (search.trim()) p.set("search", search.trim());
    if (dateFrom) p.set("dateFrom", dateFrom);
    if (dateTo) p.set("dateTo", dateTo);
    return p.toString();
  }, [status, metode, search, dateFrom, dateTo]);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/orders?${buildQuery()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setOrders(data.orders || []);
        setLoading(false);
      });
  }, [buildQuery]);

  return (
    <AdminShell
      title="MANAJEMEN PESANAN"
      subtitle="Filter pesanan, periksa Format Pemesanan outlet, ubah 11 status operasional, dan ekspor data CSV."
    >
      <section className="wise-card p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
              Cari Nomor / Pemesan / Outlet
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="JTK... atau nama outlet"
              className="wise-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
              Status Pesanan
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="wise-input"
            >
              <option value="semua">Semua Status</option>
              {ORDER_STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {ORDER_STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
              Metode Pembayaran
            </label>
            <select
              value={metode}
              onChange={(e) => setMetode(e.target.value)}
              className="wise-input"
            >
              <option value="semua">Semua Metode</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <a
              href={`/api/orders?${buildQuery()}&export=csv`}
              className="wise-btn wise-btn-lime w-full text-[13px] py-2.5 px-4"
            >
              <Download className="w-4 h-4" />
              Ekspor CSV
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[13px] pt-3 border-t border-[#0e0f0c]/10">
          <span className="font-semibold text-[#0e0f0c]">Rentang Tanggal:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="wise-input w-auto py-1.5 text-[13px]"
          />
          <span>hingga</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="wise-input w-auto py-1.5 text-[13px]"
          />
          <span className="ml-auto font-medium text-[#6a6c6a] tabular-nums">
            {orders.length} pesanan ditemukan
          </span>
        </div>
      </section>

      <section className="wise-card overflow-x-auto">
        {loading ? (
          <div className="p-10 text-center">Memuat daftar pesanan...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-[#6a6c6a]">
            Tidak ada pesanan sesuai kriteria pencarian.
          </div>
        ) : (
          <table className="w-full text-left text-[14px] border-collapse tabular-nums">
            <thead>
              <tr className="bg-[#163300] text-[#ffffff]">
                <th className="p-3.5 font-semibold">Nomor Pesanan</th>
                <th className="p-3.5 font-semibold">Format Pemesanan (Outlet)</th>
                <th className="p-3.5 font-semibold">Metode</th>
                <th className="p-3.5 font-semibold">Status</th>
                <th className="p-3.5 font-semibold text-right">Total</th>
                <th className="p-3.5 font-semibold text-right">Kelola</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8ebe6] bg-[#ffffff]">
              {orders.map((o) => (
                <tr key={o.id} className="align-top">
                  <td className="p-3.5 whitespace-nowrap">
                    <div className="font-bold text-[#0e0f0c]">{o.orderNumber}</div>
                    <div className="text-[12px] text-[#6a6c6a]">
                      {formatWaktuLengkap(o.createdAt)}
                    </div>
                  </td>
                  <td className="p-3.5 max-w-[320px]">
                    <div className="font-semibold text-[#0e0f0c]">{o.namaPemesan}</div>
                    <div className="text-[13px] text-[#163300]">{o.outletTujuan}</div>
                    <div className="text-[12px] text-[#6a6c6a] truncate">
                      {o.catatanPesanan}
                    </div>
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    {o.payments[0]?.metode || "Belum dipilih"}
                  </td>
                  <td className="p-3.5">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap font-bold text-[#163300]">
                    {formatRupiah(o.total)}
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <Link
                      href={`/admin/pesanan/${o.orderNumber}`}
                      className="wise-btn wise-btn-outline text-[12px] py-1.5 px-3.5"
                    >
                      Detail
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </AdminShell>
  );
}
