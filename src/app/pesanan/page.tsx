"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";
import { StatusBadge } from "@/components/StatusBadge";
import { ORDER_STATUS_LIST, ORDER_STATUS_META } from "@/lib/constants";
import { formatRupiah, formatWaktuLengkap } from "@/lib/format";

interface CustomerOrderRow {
  id: string;
  orderNumber: string;
  namaPemesan: string;
  outletTujuan: string;
  catatanPesanan: string;
  status: string;
  total: number;
  createdAt: string;
  items: Array<{ id: string; productName: string; variantName: string; qty: number }>;
}

export default function RiwayatPesananPage() {
  const [orders, setOrders] = useState<CustomerOrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("semua");
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const q = statusFilter !== "semua" ? `?status=${statusFilter}` : "";
      const res = await fetch(`/api/orders${q}`, { cache: "no-store" });
      if (res.status === 401) {
        setUnauthorized(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      setOrders(data.orders || []);
      setLoading(false);
    }
    load();
  }, [statusFilter]);

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <main className="mx-auto max-w-[1200px] px-5 md:px-6 pt-10 space-y-8">
        <div className="wise-dark-card p-7 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="wise-display text-[38px] md:text-[58px] text-[#9fe870]">
            RIWAYAT PESANAN
          </h1>
          <p className="text-[15px] text-[#ffffff]/90 max-w-[42ch]">
            Pantau seluruh perkembangan pesanan Anda mulai dari pembayaran, pengemasan, hingga status Dititipkan ke Outlet.
          </p>
        </div>

        {unauthorized ? (
          <div className="wise-card p-10 text-center space-y-4">
            <h2 className="wise-heading text-[26px] text-[#0e0f0c]">
              Masuk untuk Melihat Riwayat Pesanan
            </h2>
            <Link href="/masuk?next=/pesanan" className="wise-btn wise-btn-lime">
              Masuk Pelanggan
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStatusFilter("semua")}
                className={`wise-btn text-[13px] py-2 px-4 ${
                  statusFilter === "semua" ? "wise-btn-lime" : "wise-btn-fog"
                }`}
              >
                Semua Status
              </button>
              {ORDER_STATUS_LIST.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`wise-btn text-[13px] py-2 px-4 ${
                    statusFilter === st ? "wise-btn-lime" : "wise-btn-fog"
                  }`}
                >
                  {ORDER_STATUS_META[st].shortLabel}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="wise-card p-10 text-center">Memuat daftar pesanan...</div>
            ) : orders.length === 0 ? (
              <div className="wise-card p-10 text-center space-y-4">
                <h2 className="wise-heading text-[24px] text-[#0e0f0c]">
                  Belum Ada Pesanan
                </h2>
                <Link href="/katalog" className="wise-btn wise-btn-lime">
                  Mulai Pesan di Katalog
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <article
                    key={order.id}
                    className="wise-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href={`/pesanan/${order.orderNumber}`}
                          className="text-[20px] font-bold text-[#0e0f0c] hover:text-[#163300] hover:underline underline-offset-[3px] tabular-nums"
                        >
                          {order.orderNumber}
                        </Link>
                        <StatusBadge status={order.status} />
                        <span className="text-[13px] text-[#6a6c6a] tabular-nums">
                          {formatWaktuLengkap(order.createdAt)}
                        </span>
                      </div>

                      <div className="text-[15px] text-[#0e0f0c]">
                        <strong>{order.namaPemesan}</strong> · {order.outletTujuan}
                      </div>
                      <div className="text-[14px] text-[#6a6c6a]">
                        {order.items
                          .map((i) => `${i.productName} (${i.variantName}) x${i.qty}`)
                          .join(" · ")}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0">
                      <div className="text-[22px] font-bold text-[#163300] tabular-nums">
                        {formatRupiah(order.total)}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {order.status === "MENUNGGU_PEMBAYARAN" && (
                          <Link
                            href={`/pembayaran/${order.orderNumber}`}
                            className="wise-btn wise-btn-lime text-[13px] py-2 px-4"
                          >
                            Bayar Sekarang
                          </Link>
                        )}
                        <Link
                          href={`/pesanan/${order.orderNumber}`}
                          className="wise-btn wise-btn-outline text-[13px] py-2 px-4"
                        >
                          Detail dan Lacak
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      <EditorialFooter />
    </div>
  );
}
