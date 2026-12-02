"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatRupiah, formatWaktuLengkap } from "@/lib/format";

type ReportType = "penjualan" | "stok" | "pembayaran" | "pelanggan";

export default function AdminLaporanPage() {
  const [type, setType] = useState<ReportType>("penjualan");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const buildQuery = useCallback(() => {
    const p = new URLSearchParams({ type });
    if (dateFrom) p.set("dateFrom", dateFrom);
    if (dateTo) p.set("dateTo", dateTo);
    return p.toString();
  }, [type, dateFrom, dateTo]);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/reports?${buildQuery()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setReport(data);
        setLoading(false);
      });
  }, [buildQuery]);

  return (
    <AdminShell
      title="LAPORAN BISNIS"
      subtitle="Laporan penjualan, mutasi stok, rekonsiliasi pembayaran, serta pelanggan loyal dengan ekspor CSV dan cetak PDF."
    >
      <div className="no-print wise-card p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "penjualan", label: "Laporan Penjualan" },
            { id: "stok", label: "Laporan Mutasi Stok" },
            { id: "pembayaran", label: "Rekonsiliasi Pembayaran" },
            { id: "pelanggan", label: "Laporan Pelanggan Loyal" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id as ReportType)}
              className={`wise-btn text-[13px] py-2 px-4 ${
                type === t.id ? "wise-btn-lime" : "wise-btn-outline"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[13px] pt-3 border-t border-[#0e0f0c]/10">
          <span className="font-semibold text-[#0e0f0c]">Filter Periode:</span>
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
          <div className="ml-auto flex gap-2">
            <a
              href={`/api/admin/reports?${buildQuery()}&export=csv`}
              className="wise-btn wise-btn-forest text-[13px] py-2 px-4"
            >
              <Download className="w-4 h-4" />
              Unduh CSV
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="wise-btn wise-btn-outline text-[13px] py-2 px-4"
            >
              <Printer className="w-4 h-4" />
              Cetak PDF
            </button>
          </div>
        </div>
      </div>

      {loading || !report ? (
        <div className="wise-card p-10 text-center">Menyusun laporan...</div>
      ) : (
        <div className="space-y-6">
          {type === "penjualan" && report.summary && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
                <div className="wise-card p-4">
                  <div className="text-[12px] text-[#6a6c6a]">Total Transaksi</div>
                  <div className="text-[24px] font-bold text-[#0e0f0c] mt-1">
                    {report.summary.totalTransaksi}
                  </div>
                </div>
                <div className="wise-card p-4">
                  <div className="text-[12px] text-[#6a6c6a]">Omzet Kotor Produk</div>
                  <div className="text-[22px] font-bold text-[#0e0f0c] mt-1">
                    {formatRupiah(report.summary.omzetKotor)}
                  </div>
                </div>
                <div className="wise-card p-4">
                  <div className="text-[12px] text-[#6a6c6a]">Total Biaya Layanan</div>
                  <div className="text-[22px] font-bold text-[#0e0f0c] mt-1">
                    {formatRupiah(report.summary.biayaLayanan)}
                  </div>
                </div>
                <div className="rounded-[10px] bg-[#163300] text-[#ffffff] p-4">
                  <div className="text-[12px] text-[#ffffff]/75">
                    Pendapatan Lunas Bersih
                  </div>
                  <div className="text-[22px] font-bold text-[#9fe870] mt-1">
                    {formatRupiah(report.summary.pendapatanBersih)}
                  </div>
                </div>
              </div>

              <div className="wise-card overflow-x-auto">
                <table className="w-full text-left text-[14px] border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-[#163300] text-[#ffffff]">
                      <th className="p-3 font-semibold">Nomor Pesanan</th>
                      <th className="p-3 font-semibold">Waktu</th>
                      <th className="p-3 font-semibold">Pemesan dan Outlet</th>
                      <th className="p-3 font-semibold">Status</th>
                      <th className="p-3 font-semibold text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8ebe6] bg-[#ffffff]">
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {(report.rows || []).map((o: any) => (
                      <tr key={o.id}>
                        <td className="p-3 font-semibold text-[#0e0f0c]">
                          {o.orderNumber}
                        </td>
                        <td className="p-3">{formatWaktuLengkap(o.createdAt)}</td>
                        <td className="p-3">
                          {o.namaPemesan} · {o.outletTujuan}
                        </td>
                        <td className="p-3">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="p-3 text-right font-semibold text-[#163300]">
                          {formatRupiah(o.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {type === "stok" && (
            <div className="wise-card overflow-x-auto">
              <table className="w-full text-left text-[14px] border-collapse tabular-nums">
                <thead>
                  <tr className="bg-[#163300] text-[#ffffff]">
                    <th className="p-3 font-semibold">Waktu</th>
                    <th className="p-3 font-semibold">Produk dan Varian</th>
                    <th className="p-3 font-semibold">Jenis</th>
                    <th className="p-3 font-semibold">Jumlah</th>
                    <th className="p-3 font-semibold">Alasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8ebe6] bg-[#ffffff]">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {(report.rows || []).map((h: any) => (
                    <tr key={h.id}>
                      <td className="p-3">{formatWaktuLengkap(h.waktu)}</td>
                      <td className="p-3 font-medium text-[#0e0f0c]">
                        {h.variant.product.nama} ({h.variant.namaVarian})
                      </td>
                      <td className="p-3">{h.jenisPerubahan}</td>
                      <td className="p-3">{h.jumlah}</td>
                      <td className="p-3">{h.alasan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {type === "pembayaran" && report.summary && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 tabular-nums">
                <div className="rounded-[10px] bg-[#163300] text-[#ffffff] p-4">
                  <div className="text-[12px] text-[#ffffff]/75">Transaksi Sukses</div>
                  <div className="text-[22px] font-bold text-[#9fe870] mt-1">
                    {formatRupiah(report.summary.suksesTotal)} ({report.summary.suksesCount})
                  </div>
                </div>
                <div className="wise-card p-4">
                  <div className="text-[12px] text-[#6a6c6a]">Gagal / Kedaluwarsa</div>
                  <div className="text-[22px] font-bold text-[#0e0f0c] mt-1">
                    {report.summary.gagalCount} transaksi
                  </div>
                </div>
                <div className="wise-card p-4">
                  <div className="text-[12px] text-[#6a6c6a]">Total Refund</div>
                  <div className="text-[22px] font-bold text-[#0e0f0c] mt-1">
                    {formatRupiah(report.summary.refundTotal)} ({report.summary.refundCount})
                  </div>
                </div>
              </div>

              <div className="wise-card overflow-x-auto">
                <table className="w-full text-left text-[14px] border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-[#163300] text-[#ffffff]">
                      <th className="p-3 font-semibold">Referensi</th>
                      <th className="p-3 font-semibold">Nomor Pesanan</th>
                      <th className="p-3 font-semibold">Metode</th>
                      <th className="p-3 font-semibold">Status</th>
                      <th className="p-3 font-semibold text-right">Jumlah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8ebe6] bg-[#ffffff]">
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {(report.rows || []).map((p: any) => (
                      <tr key={p.id}>
                        <td className="p-3 font-medium text-[#0e0f0c]">
                          {p.gatewayRefId}
                        </td>
                        <td className="p-3">{p.order.orderNumber}</td>
                        <td className="p-3">{p.metode}</td>
                        <td className="p-3 font-semibold text-[#163300]">{p.status}</td>
                        <td className="p-3 text-right">{formatRupiah(p.jumlah)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {type === "pelanggan" && (
            <div className="wise-card overflow-x-auto">
              <table className="w-full text-left text-[14px] border-collapse tabular-nums">
                <thead>
                  <tr className="bg-[#163300] text-[#ffffff]">
                    <th className="p-3 font-semibold">Pelanggan</th>
                    <th className="p-3 font-semibold">Email</th>
                    <th className="p-3 font-semibold text-right">Jumlah Pesanan</th>
                    <th className="p-3 font-semibold text-right">Total Transaksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8ebe6] bg-[#ffffff]">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {(report.rows || []).map((c: any) => (
                    <tr key={c.id}>
                      <td className="p-3 font-semibold text-[#0e0f0c]">{c.nama}</td>
                      <td className="p-3">{c.email}</td>
                      <td className="p-3 text-right">{c.totalOrders}</td>
                      <td className="p-3 text-right font-bold text-[#163300]">
                        {formatRupiah(c.totalSpend)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
