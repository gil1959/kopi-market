"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatRupiah } from "@/lib/format";

interface DashboardData {
  summary: {
    totalSales: number;
    totalOrders: number;
    paidOrders: number;
    newCustomersCount: number;
    lowStockCount: number;
    complaintsCount: number;
  };
  statusBreakdown: Array<{ status: string; label: string; count: number }>;
  categoryRevenue: Array<{ category: string; revenue: number }>;
  topProducts: Array<{ nama: string; qty: number; revenue: number }>;
  salesTrend: Array<{ date: string; revenue: number }>;
  lowStockVariants: Array<{
    id: string;
    productName: string;
    variantName: string;
    sku: string;
    available: number;
    threshold: number;
  }>;
  alerts: {
    newOrdersPending: Array<{
      orderNumber: string;
      namaPemesan: string;
      outletTujuan: string;
      status: string;
      total: number;
    }>;
    failedPayments: Array<{
      id: string;
      metode: string;
      jumlah: number;
      order: { orderNumber: string; namaPemesan: string };
    }>;
    recentComplaints: Array<{
      orderNumber: string;
      namaPemesan: string;
      outletTujuan: string;
    }>;
  };
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState("semua");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ range });
    if (range === "custom" && dateFrom) params.set("dateFrom", dateFrom);
    if (range === "custom" && dateTo) params.set("dateTo", dateTo);
    const res = await fetch(`/api/admin/dashboard?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }, [range, dateFrom, dateTo]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const maxTrend = Math.max(
    1,
    ...(data?.salesTrend.map((t) => t.revenue) || [1])
  );
  const maxCatRev = Math.max(
    1,
    ...(data?.categoryRevenue.map((c) => c.revenue) || [1])
  );
  const totalStatusCount = Math.max(
    1,
    data?.statusBreakdown.reduce((s, b) => s + b.count, 0) || 1
  );

  return (
    <AdminShell
      title="DASHBOARD PENGELOLA"
      subtitle="Ringkasan penjualan, grafik operasional, serta peringatan stok dan pesanan masuk."
    >
      {/* Segmented Range Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "harian", label: "Hari Ini" },
          { key: "mingguan", label: "7 Hari Terakhir" },
          { key: "bulanan", label: "30 Hari Terakhir" },
          { key: "semua", label: "Seluruh Periode" },
          { key: "custom", label: "Rentang Khusus" },
        ].map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setRange(opt.key)}
            className={`wise-btn text-[13px] py-2 px-4 ${
              range === opt.key ? "wise-btn-lime" : "wise-btn-fog"
            }`}
          >
            {opt.label}
          </button>
        ))}

        {range === "custom" && (
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="wise-input w-auto py-1.5 text-[13px]"
            />
            <span className="text-[13px]">hingga</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="wise-input w-auto py-1.5 text-[13px]"
            />
          </div>
        )}
      </div>

      {loading || !data ? (
        <div className="wise-card p-10 text-center">Menghitung ringkasan data...</div>
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-[10px] bg-[#163300] text-[#ffffff] p-5">
              <div className="text-[12px] font-medium text-[#ffffff]/75">
                Total Penjualan Lunas
              </div>
              <div className="mt-2 text-[22px] font-bold text-[#9fe870] tabular-nums">
                {formatRupiah(data.summary.totalSales)}
              </div>
            </div>
            <div className="wise-card p-5">
              <div className="text-[12px] font-medium text-[#6a6c6a]">Total Pesanan</div>
              <div className="mt-2 text-[26px] font-bold text-[#0e0f0c] tabular-nums">
                {data.summary.totalOrders}
              </div>
              <div className="text-[12px] text-[#6a6c6a] mt-0.5 tabular-nums">
                {data.summary.paidOrders} lunas
              </div>
            </div>
            <div className="wise-card p-5">
              <div className="text-[12px] font-medium text-[#6a6c6a]">
                Pelanggan Terdaftar
              </div>
              <div className="mt-2 text-[26px] font-bold text-[#0e0f0c] tabular-nums">
                {data.summary.newCustomersCount}
              </div>
            </div>
            <div className="wise-card p-5">
              <div className="text-[12px] font-medium text-[#6a6c6a]">
                Varian Stok Menipis
              </div>
              <div
                className={`mt-2 text-[26px] font-bold tabular-nums ${
                  data.summary.lowStockCount > 0 ? "text-[#cb272f]" : "text-[#0e0f0c]"
                }`}
              >
                {data.summary.lowStockCount}
              </div>
            </div>
            <div className="wise-card p-5">
              <div className="text-[12px] font-medium text-[#6a6c6a]">
                Komplain Aktif
              </div>
              <div
                className={`mt-2 text-[26px] font-bold tabular-nums ${
                  data.summary.complaintsCount > 0 ? "text-[#cb272f]" : "text-[#0e0f0c]"
                }`}
              >
                {data.summary.complaintsCount}
              </div>
            </div>
          </section>

          {/* Charts Row */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 wise-card p-6 space-y-4">
              <h2 className="text-[18px] font-bold text-[#0e0f0c]">
                Tren Penjualan dari Waktu ke Waktu
              </h2>
              {data.salesTrend.length === 0 ? (
                <p className="text-[14px] text-[#6a6c6a] py-8">
                  Belum ada data penjualan pada rentang tanggal ini.
                </p>
              ) : (
                <div className="space-y-3 pt-2">
                  <div className="h-[190px] flex items-end gap-3 border-b border-[#0e0f0c]/15 pb-2 px-1">
                    {data.salesTrend.map((point) => {
                      const pct = Math.max(10, Math.round((point.revenue / maxTrend) * 100));
                      return (
                        <div
                          key={point.date}
                          className="flex-1 flex flex-col items-center justify-end h-full gap-1.5"
                        >
                          <span className="text-[11px] font-semibold text-[#6a6c6a] tabular-nums">
                            {Math.round(point.revenue / 1000)}rb
                          </span>
                          <div
                            className="w-full max-w-[44px] rounded-t-[6px] bg-[#163300]"
                            style={{ height: `${pct}%` }}
                            title={`${point.date}: ${formatRupiah(point.revenue)}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between gap-2 text-[11px] text-[#6a6c6a] tabular-nums">
                    {data.salesTrend.map((point) => (
                      <span key={point.date} className="flex-1 text-center truncate">
                        {point.date.slice(5)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 wise-card p-6 space-y-4">
              <h2 className="text-[18px] font-bold text-[#0e0f0c]">
                Pendapatan per Kategori
              </h2>
              {data.categoryRevenue.length === 0 ? (
                <p className="text-[14px] text-[#6a6c6a]">Belum ada data kategori.</p>
              ) : (
                <div className="space-y-3.5 tabular-nums">
                  {data.categoryRevenue.map((item, idx) => {
                    const widthPct = Math.max(8, Math.round((item.revenue / maxCatRev) * 100));
                    return (
                      <div key={item.category} className="space-y-1.5">
                        <div className="flex justify-between text-[13px] font-medium">
                          <span className="text-[#0e0f0c]">{item.category}</span>
                          <span className="text-[#163300] font-semibold">
                            {formatRupiah(item.revenue)}
                          </span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-[#ffffff] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              idx === 0 ? "bg-[#9fe870]" : "bg-[#163300]"
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Status Breakdown + Top Products */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 wise-card p-6 space-y-4">
              <h2 className="text-[18px] font-bold text-[#0e0f0c]">
                Proporsi Status Pesanan
              </h2>
              <div className="space-y-3 tabular-nums">
                {data.statusBreakdown.map((st) => {
                  const pct = Math.round((st.count / totalStatusCount) * 100);
                  return (
                    <div key={st.status} className="space-y-1">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-medium text-[#0e0f0c]">{st.label}</span>
                        <span className="text-[#6a6c6a]">
                          {st.count} pesanan ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#ffffff] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#054d28]"
                          style={{ width: `${Math.max(5, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 wise-card p-6 space-y-4">
              <h2 className="text-[18px] font-bold text-[#0e0f0c]">
                Produk Kopi Terlaris
              </h2>
              <div className="overflow-x-auto bg-[#ffffff] rounded-[10px] border border-[#0e0f0c]/8">
                <table className="w-full text-left text-[13px] tabular-nums">
                  <thead>
                    <tr className="border-b border-[#e8ebe6] text-[#6a6c6a]">
                      <th className="p-3 font-semibold">Produk</th>
                      <th className="p-3 font-semibold text-right">Terjual</th>
                      <th className="p-3 font-semibold text-right">Pendapatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8ebe6]">
                    {data.topProducts.map((p) => (
                      <tr key={p.nama}>
                        <td className="p-3 font-medium text-[#0e0f0c]">{p.nama}</td>
                        <td className="p-3 text-right">{p.qty}</td>
                        <td className="p-3 text-right font-semibold text-[#163300]">
                          {formatRupiah(p.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Operational Alerts */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="wise-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-bold text-[#0e0f0c]">
                  Peringatan Stok Menipis
                </h2>
                <Link href="/admin/produk" className="wise-link text-[13px]">
                  Kelola Stok
                </Link>
              </div>
              {data.lowStockVariants.length === 0 ? (
                <p className="text-[14px] text-[#6a6c6a]">
                  Seluruh varian stok berada di atas ambang batas aman.
                </p>
              ) : (
                <ul className="space-y-2.5 text-[14px] tabular-nums">
                  {data.lowStockVariants.map((v) => (
                    <li
                      key={v.id}
                      className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/8 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold text-[#0e0f0c]">{v.productName}</div>
                        <div className="text-[12px] text-[#6a6c6a]">
                          {v.variantName} · SKU {v.sku}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-[6px] bg-[#cb272f]/12 text-[#cb272f] text-[12px] font-semibold">
                        Sisa {v.available} (batas {v.threshold})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="wise-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-bold text-[#0e0f0c]">
                  Pesanan Masuk dan Komplain
                </h2>
                <Link href="/admin/pesanan" className="wise-link text-[13px]">
                  Kelola Pesanan
                </Link>
              </div>

              <div className="space-y-2.5 text-[14px]">
                {data.alerts.recentComplaints.map((c) => (
                  <div
                    key={c.orderNumber}
                    className="rounded-[10px] border border-[#cb272f] bg-[#ffffff] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-[#cb272f] font-semibold">
                        Komplain Baru · {c.orderNumber}
                      </div>
                      <div className="text-[13px] text-[#6a6c6a]">
                        {c.namaPemesan} · {c.outletTujuan}
                      </div>
                    </div>
                    <Link
                      href={`/admin/pesanan/${c.orderNumber}`}
                      className="wise-link text-[13px] shrink-0"
                    >
                      Tinjau
                    </Link>
                  </div>
                ))}

                {data.alerts.newOrdersPending.map((o) => (
                  <div
                    key={o.orderNumber}
                    className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/8 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0e0f0c] tabular-nums">
                          {o.orderNumber}
                        </span>
                        <StatusBadge status={o.status} />
                      </div>
                      <div className="text-[13px] text-[#6a6c6a] mt-0.5">
                        {o.namaPemesan} · {o.outletTujuan}
                      </div>
                    </div>
                    <Link
                      href={`/admin/pesanan/${o.orderNumber}`}
                      className="wise-link text-[13px] shrink-0"
                    >
                      Buka
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  );
}
