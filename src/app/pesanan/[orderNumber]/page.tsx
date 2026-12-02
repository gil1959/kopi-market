"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Printer, Star } from "lucide-react";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";
import { StatusBadge } from "@/components/StatusBadge";
import {
  LINEAR_ORDER_FLOW,
  ORDER_STATUS_META,
  OrderStatusKey,
} from "@/lib/constants";
import { formatRupiah, formatWaktuLengkap } from "@/lib/format";

interface OrderDetailData {
  id: string;
  orderNumber: string;
  namaPemesan: string;
  outletTujuan: string;
  catatanPesanan: string;
  status: OrderStatusKey;
  subtotal: number;
  biayaLayanan: number;
  diskon: number;
  voucherCode: string | null;
  total: number;
  cancelReason: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    variantName: string;
    sku: string;
    qty: number;
    hargaSatuan: number;
    subtotal: number;
    variant: { product: { id: string; slug: string; gambar: string } };
  }>;
  statusHistory: Array<{
    id: string;
    status: string;
    keterangan: string;
    actorType: string;
    actorName: string;
    waktu: string;
  }>;
  payments: Array<{
    id: string;
    metode: string;
    gatewayRefId: string;
    jumlah: number;
    status: string;
    waktu: string;
  }>;
  reviews: Array<{
    id: string;
    productId: string;
    rating: number;
    komentar: string;
  }>;
}

export default function CustomerOrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const router = useRouter();
  const orderNumber = params.orderNumber;

  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [showReturnBox, setShowReturnBox] = useState(false);
  const [reviewDrafts, setReviewDrafts] = useState<
    Record<string, { rating: number; komentar: string }>
  >({});

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderNumber}`, { cache: "no-store" });
      if (res.status === 401) {
        router.push(`/masuk?next=/pesanan/${orderNumber}`);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setOrder(data.order);
      } else {
        setErrorMsg(data.error || "Pesanan tidak ditemukan.");
      }
    } finally {
      setLoading(false);
    }
  }, [orderNumber, router]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function runCustomerAction(
    action: "customer_cancel" | "customer_complete" | "customer_return"
  ) {
    setBusy(true);
    setErrorMsg("");
    setMessage("");
    try {
      const res = await fetch(`/api/orders/${orderNumber}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, alasan: reasonText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memperbarui status pesanan.");
        return;
      }
      setMessage("Status pesanan berhasil diperbarui.");
      setShowReturnBox(false);
      setReasonText("");
      await loadOrder();
    } finally {
      setBusy(false);
    }
  }

  async function submitReview(productId: string) {
    if (!order) return;
    const draft = reviewDrafts[productId] || { rating: 5, komentar: "" };
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          orderId: order.id,
          rating: draft.rating,
          komentar: draft.komentar,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mengirim ulasan.");
        return;
      }
      setMessage("Ulasan dan rating Anda telah disimpan.");
      await loadOrder();
    } finally {
      setBusy(false);
    }
  }

  const currentStep = order ? ORDER_STATUS_META[order.status]?.stepIndex || 0 : 0;

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <main className="mx-auto max-w-[1200px] px-5 md:px-6 pt-8 space-y-8">
        <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#e8ebe6]">
          <Link href="/pesanan" className="wise-link text-[15px]">
            Kembali ke Riwayat Pesanan
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="wise-btn wise-btn-outline text-[14px] py-2 px-4"
          >
            <Printer className="w-4 h-4" />
            Cetak Invoice
          </button>
        </div>

        {loading ? (
          <div className="wise-card p-10 text-center">Memuat detail pesanan...</div>
        ) : !order ? (
          <div className="wise-card p-10 text-center">
            {errorMsg || "Pesanan tidak ditemukan."}
          </div>
        ) : (
          <div className="space-y-8">
            {message && (
              <div className="no-print rounded-[10px] bg-[#e2f6d5] text-[#163300] px-4 py-3 text-[14px] font-medium">
                {message}
              </div>
            )}
            {errorMsg && (
              <div className="no-print rounded-[10px] border border-[#cb272f] bg-[#ffffff] px-4 py-3 text-[14px] font-medium text-[#cb272f]">
                {errorMsg}
              </div>
            )}

            {/* Header Invoice & 6-Step Progress */}
            <section className="wise-dark-card p-6 md:p-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#ffffff]/15 pb-6">
                <div className="space-y-2">
                  <div className="text-[13px] font-semibold text-[#9fe870]">
                    Invoice dan Pelacakan Pesanan
                  </div>
                  <h1 className="wise-display text-[32px] md:text-[46px] text-[#ffffff] tabular-nums">
                    {order.orderNumber}
                  </h1>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <StatusBadge status={order.status} />
                    <span className="text-[13px] text-[#ffffff]/75 tabular-nums">
                      Dibuat {formatWaktuLengkap(order.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="text-left md:text-right">
                  <div className="text-[13px] text-[#ffffff]/75">Total Transaksi</div>
                  <div className="text-[30px] font-black text-[#9fe870] tabular-nums">
                    {formatRupiah(order.total)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {LINEAR_ORDER_FLOW.map((st, idx) => {
                  const meta = ORDER_STATUS_META[st];
                  const reached = currentStep >= meta.stepIndex && currentStep <= 6;
                  const isCurrent = order.status === st;
                  return (
                    <div
                      key={st}
                      className={`p-3 rounded-[10px] text-[13px] ${
                        isCurrent
                          ? "bg-[#9fe870] text-[#163300] font-bold"
                          : reached
                          ? "bg-[#054d28] text-[#ffffff]"
                          : "bg-[#ffffff]/8 text-[#ffffff]/60"
                      }`}
                    >
                      <div className="text-[11px] opacity-80 tabular-nums">
                        Tahap {idx + 1}
                      </div>
                      <div className="mt-1">{meta.label}</div>
                    </div>
                  );
                })}
              </div>

              <div className="no-print flex flex-wrap gap-3 pt-1">
                {order.status === "MENUNGGU_PEMBAYARAN" && (
                  <Link
                    href={`/pembayaran/${order.orderNumber}`}
                    className="wise-btn wise-btn-lime"
                  >
                    Lanjutkan Pembayaran
                  </Link>
                )}

                {order.status === "DITITIPKAN_KE_OUTLET" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runCustomerAction("customer_complete")}
                    className="wise-btn wise-btn-lime"
                  >
                    Konfirmasi Pesanan Sudah Diterima
                  </button>
                )}

                {(order.status === "MENUNGGU_PEMBAYARAN" ||
                  order.status === "PEMBAYARAN_DIKONFIRMASI") && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runCustomerAction("customer_cancel")}
                    className="wise-btn bg-[#054d28] text-[#ffffff] hover:bg-[#cb272f]"
                  >
                    Batalkan Pesanan
                  </button>
                )}

                {order.status === "DITERIMA_SELESAI" && (
                  <button
                    type="button"
                    onClick={() => setShowReturnBox((v) => !v)}
                    className="wise-btn bg-[#054d28] text-[#ffffff]"
                  >
                    Ajukan Retur atau Komplain
                  </button>
                )}
              </div>

              {showReturnBox && (
                <div className="no-print rounded-[10px] bg-[#ffffff] text-[#454745] p-5 space-y-3">
                  <div className="text-[16px] font-bold text-[#0e0f0c]">
                    Formulir Pengajuan Retur dan Komplain
                  </div>
                  <textarea
                    rows={3}
                    value={reasonText}
                    onChange={(e) => setReasonText(e.target.value)}
                    placeholder="Jelaskan kendala pesanan Anda..."
                    className="wise-input"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runCustomerAction("customer_return")}
                      className="wise-btn bg-[#cb272f] text-[#ffffff] text-[14px]"
                    >
                      Kirim Pengajuan Retur
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReturnBox(false)}
                      className="wise-btn wise-btn-outline text-[14px]"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Details & Audit Trail */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-6">
                <section className="wise-card p-6 space-y-3">
                  <h2 className="text-[19px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                    Format Pemesanan (Penitipan Outlet)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
                    <div>
                      <div className="text-[#6a6c6a]">Nama Pemesan</div>
                      <div className="mt-0.5 font-semibold text-[#0e0f0c]">
                        {order.namaPemesan}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#6a6c6a]">Outlet Tujuan</div>
                      <div className="mt-0.5 font-semibold text-[#0e0f0c]">
                        {order.outletTujuan}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-[#6a6c6a]">Detail Pesanan</div>
                      <div className="mt-0.5 text-[#0e0f0c]">{order.catatanPesanan}</div>
                    </div>
                  </div>
                </section>

                <section className="wise-card p-6 space-y-4">
                  <h2 className="text-[19px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                    Rincian Item Pesanan
                  </h2>
                  <div className="divide-y divide-[#0e0f0c]/10">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 flex items-center justify-between gap-4 text-[14px] tabular-nums"
                      >
                        <div>
                          <div className="font-semibold text-[#0e0f0c]">
                            {item.productName}
                          </div>
                          <div className="text-[13px] text-[#6a6c6a]">
                            {item.variantName} · SKU {item.sku} · {item.qty} x{" "}
                            {formatRupiah(item.hargaSatuan)}
                          </div>
                        </div>
                        <div className="font-bold text-[#0e0f0c]">
                          {formatRupiah(item.subtotal)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-[#0e0f0c]/15 pt-4 space-y-1.5 text-[14px] tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#6a6c6a]">Subtotal</span>
                      <span>{formatRupiah(order.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6a6c6a]">Biaya Layanan Titip</span>
                      <span>{formatRupiah(order.biayaLayanan)}</span>
                    </div>
                    {order.diskon > 0 && (
                      <div className="flex justify-between text-[#054d28] font-semibold">
                        <span>Diskon ({order.voucherCode})</span>
                        <span>{formatRupiah(-order.diskon)}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-[#0e0f0c]/10 text-[20px] font-bold text-[#163300]">
                      <span>Total</span>
                      <span>{formatRupiah(order.total)}</span>
                    </div>
                  </div>
                </section>

                {order.status === "DITERIMA_SELESAI" && (
                  <section className="no-print wise-card p-6 space-y-4">
                    <h2 className="text-[19px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                      Beri Ulasan dan Rating Produk
                    </h2>
                    {order.items.map((item) => {
                      const prodId = item.variant.product.id;
                      const existingRev = order.reviews.find(
                        (r) => r.productId === prodId
                      );
                      const draft = reviewDrafts[prodId] || {
                        rating: existingRev?.rating || 5,
                        komentar: existingRev?.komentar || "",
                      };

                      return (
                        <div
                          key={item.id}
                          className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/10 p-4 space-y-3"
                        >
                          <div className="text-[16px] font-bold text-[#0e0f0c]">
                            {item.productName}
                          </div>
                          {existingRev ? (
                            <div className="text-[14px] text-[#163300] bg-[#e2f6d5] rounded-[10px] p-3">
                              Ulasan tercatat dengan rating {existingRev.rating} dari 5: &ldquo;{existingRev.komentar}&rdquo;
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-1.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() =>
                                      setReviewDrafts((prev) => ({
                                        ...prev,
                                        [prodId]: { ...draft, rating: star },
                                      }))
                                    }
                                    className="p-1 cursor-pointer"
                                    aria-label={`Beri rating ${star}`}
                                  >
                                    <Star
                                      className="w-5 h-5 text-[#163300]"
                                      fill={star <= draft.rating ? "#163300" : "none"}
                                      strokeWidth={1.6}
                                    />
                                  </button>
                                ))}
                                <span className="text-[14px] font-semibold ml-2 tabular-nums">
                                  {draft.rating} / 5
                                </span>
                              </div>
                              <textarea
                                rows={2}
                                value={draft.komentar}
                                onChange={(e) =>
                                  setReviewDrafts((prev) => ({
                                    ...prev,
                                    [prodId]: { ...draft, komentar: e.target.value },
                                  }))
                                }
                                placeholder="Tuliskan pengalaman rasa kopi dan ketepatan penitipan outlet..."
                                className="wise-input"
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => submitReview(prodId)}
                                className="wise-btn wise-btn-lime text-[14px] py-2 px-5"
                              >
                                Kirim Ulasan
                              </button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </section>
                )}
              </div>

              <aside className="lg:col-span-5 wise-card p-6 space-y-5">
                <h2 className="text-[19px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                  Riwayat Status (Audit Trail)
                </h2>
                <ol className="space-y-4">
                  {order.statusHistory.map((h) => (
                    <li
                      key={h.id}
                      className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/8 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={h.status} />
                        <span className="text-[12px] text-[#6a6c6a] tabular-nums">
                          {formatWaktuLengkap(h.waktu)}
                        </span>
                      </div>
                      <p className="text-[14px] text-[#0e0f0c]">{h.keterangan}</p>
                      <div className="text-[12px] text-[#6a6c6a]">
                        Pelaksana: {h.actorName} ({h.actorType})
                      </div>
                    </li>
                  ))}
                </ol>
              </aside>
            </div>
          </div>
        )}
      </main>
      <EditorialFooter />
    </div>
  );
}
