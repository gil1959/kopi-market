"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, RefreshCw } from "lucide-react";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";
import { StatusBadge } from "@/components/StatusBadge";
import { PAYMENT_METHODS } from "@/lib/constants";
import { formatRupiah, formatWaktuLengkap } from "@/lib/format";

interface PaymentLog {
  id: string;
  metode: string;
  gatewayRefId: string;
  jumlah: number;
  status: string;
  catatan: string | null;
  waktu: string;
}

interface OrderPaymentView {
  id: string;
  orderNumber: string;
  namaPemesan: string;
  outletTujuan: string;
  catatanPesanan: string;
  status: string;
  subtotal: number;
  biayaLayanan: number;
  diskon: number;
  total: number;
  paymentExpiresAt: string;
  payments: PaymentLog[];
}

export default function PaymentPage() {
  const params = useParams<{ orderNumber: string }>();
  const router = useRouter();
  const orderNumber = params.orderNumber;

  const [order, setOrder] = useState<OrderPaymentView | null>(null);
  const [activeMethods, setActiveMethods] = useState<string[]>(
    PAYMENT_METHODS.map((m) => m.code)
  );
  const [selectedMethod, setSelectedMethod] = useState<string>("QRIS");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [remainingText, setRemainingText] = useState("");

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, cfgRes] = await Promise.all([
        fetch(`/api/orders/${orderNumber}`, { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
      ]);
      if (ordRes.status === 401) {
        router.push(`/masuk?next=/pembayaran/${orderNumber}`);
        return;
      }
      const ordData = await ordRes.json();
      const cfgData = await cfgRes.json();
      if (ordRes.ok) {
        setOrder(ordData.order);
        if (ordData.order?.payments?.[0]?.metode) {
          setSelectedMethod(ordData.order.payments[0].metode);
        }
      } else {
        setErrorMsg(ordData.error || "Pesanan tidak ditemukan.");
      }
      if (cfgData?.config?.activePaymentMethods) {
        setActiveMethods(cfgData.config.activePaymentMethods);
      }
    } finally {
      setLoading(false);
    }
  }, [orderNumber, router]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (!order || order.status !== "MENUNGGU_PEMBAYARAN") {
      setRemainingText("");
      return;
    }
    const updateTimer = () => {
      const diff = new Date(order.paymentExpiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setRemainingText("Waktu pembayaran berakhir");
        return;
      }
      const hrs = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);
      setRemainingText(
        `${String(hrs).padStart(2, "0")} jam ${String(mins).padStart(2, "0")} menit ${String(secs).padStart(2, "0")} detik`
      );
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [order]);

  async function triggerPaymentAction(
    action: "create" | "retry" | "simulate_paid" | "simulate_failed" | "simulate_expired"
  ) {
    setBusy(true);
    setErrorMsg("");
    setNotice("");
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          orderNumber,
          metode: selectedMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memproses pembayaran.");
        return;
      }
      setNotice(data.message || "Transaksi pembayaran demo telah diperbarui.");
      await loadOrder();
    } finally {
      setBusy(false);
    }
  }

  const methodMeta =
    PAYMENT_METHODS.find((m) => m.code === selectedMethod) || PAYMENT_METHODS[0];
  const enabledMethods = PAYMENT_METHODS.filter((m) =>
    activeMethods.includes(m.code)
  );

  const isPaid =
    order &&
    [
      "PEMBAYARAN_DIKONFIRMASI",
      "DIPROSES",
      "DIKEMAS",
      "DITITIPKAN_KE_OUTLET",
      "DITERIMA_SELESAI",
    ].includes(order.status);

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <main className="mx-auto max-w-[1200px] px-5 md:px-6 pt-10 space-y-8">
        <div className="wise-dark-card p-7 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="wise-display text-[38px] md:text-[58px] text-[#9fe870]">
            PEMBAYARAN
          </h1>
          <div className="text-[15px] text-[#ffffff]/90 tabular-nums">
            Simulasi Gateway Demo · Pesanan {orderNumber}
          </div>
        </div>

        {loading ? (
          <div className="wise-card p-10 text-center">Memuat detail tagihan...</div>
        ) : !order ? (
          <div className="wise-card p-10 text-center space-y-4">
            <p>{errorMsg || "Tagihan tidak ditemukan."}</p>
            <Link href="/pesanan" className="wise-btn wise-btn-lime">
              Lihat Riwayat Pesanan
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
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

              {isPaid ? (
                <div className="wise-dark-card p-8 space-y-5">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-8 h-8 text-[#9fe870]" strokeWidth={1.8} />
                    <h2 className="wise-heading text-[28px] text-[#9fe870]">
                      Pembayaran Terkonfirmasi
                    </h2>
                  </div>
                  <p className="text-[15px] leading-[1.55] text-[#ffffff]/90">
                    Pembayaran untuk pesanan {order.orderNumber} telah diterima. Stok reservasi dikonfirmasi dan admin segera menyiapkan pesanan menuju {order.outletTujuan}.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <Link
                      href={`/pesanan/${order.orderNumber}`}
                      className="wise-btn wise-btn-lime"
                    >
                      Pantau Pesanan dan Invoice
                    </Link>
                    <Link
                      href="/katalog"
                      className="text-[#9fe870] font-semibold underline underline-offset-[3px]"
                    >
                      Belanja Kopi Lagi
                    </Link>
                  </div>
                </div>
              ) : order.status === "KEDALUWARSA" ? (
                <div className="wise-card p-8 space-y-5">
                  <h2 className="wise-heading text-[28px] text-[#0e0f0c]">
                    Tagihan Kedaluwarsa
                  </h2>
                  <p className="text-[15px] text-[#6a6c6a]">
                    Batas waktu pembayaran berakhir sehingga stok reservasi telah dilepas kembali. Anda dapat mengaktifkan pembayaran ulang selama belum dibatalkan admin.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => triggerPaymentAction("retry")}
                    className="wise-btn wise-btn-lime"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Bayar Ulang (Aktifkan Tagihan Baru)
                  </button>
                </div>
              ) : (
                <>
                  <section className="wise-card p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0e0f0c]/10 pb-3">
                      <h2 className="text-[20px] font-bold text-[#0e0f0c]">
                        Pilih Metode Pembayaran
                      </h2>
                      {remainingText && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#e2f6d5] text-[#163300] text-[13px] font-semibold tabular-nums">
                          <Clock className="w-4 h-4" />
                          {remainingText}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {enabledMethods.map((method) => {
                        const active = selectedMethod === method.code;
                        return (
                          <button
                            key={method.code}
                            type="button"
                            onClick={() => setSelectedMethod(method.code)}
                            className={`text-left p-4 rounded-[10px] border cursor-pointer transition-colors ${
                              active
                                ? "bg-[#163300] text-[#ffffff] border-[#163300]"
                                : "bg-[#ffffff] text-[#0e0f0c] border-[#868685]/50 hover:border-[#163300] hover:bg-[#e2f6d5]/40"
                            }`}
                          >
                            <div
                              className={`text-[12px] font-semibold ${
                                active ? "text-[#9fe870]" : "text-[#6a6c6a]"
                              }`}
                            >
                              {method.group}
                            </div>
                            <div className="text-[16px] font-bold mt-0.5">
                              {method.label}
                            </div>
                            <div
                              className={`text-[13px] mt-1 leading-[1.35] ${
                                active ? "text-[#ffffff]/80" : "text-[#6a6c6a]"
                              }`}
                            >
                              {method.description}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="wise-card p-6 space-y-5">
                    <h3 className="text-[19px] font-bold text-[#0e0f0c]">
                      Instruksi Kanal {methodMeta.label}
                    </h3>

                    <div className="bg-[#ffffff] rounded-[10px] border border-[#0e0f0c]/12 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-[13px] text-[#6a6c6a]">
                          Nomor Tujuan / Kode Pembayaran Demo
                        </div>
                        <div className="text-[22px] font-bold text-[#163300] tabular-nums">
                          {methodMeta.accountNumber}
                        </div>
                        <div className="text-[14px] text-[#454745] tabular-nums">
                          Nominal tepat: <strong>{formatRupiah(order.total)}</strong>
                        </div>
                      </div>

                      {selectedMethod === "QRIS" && (
                        <div className="w-[100px] h-[100px] rounded-[10px] border border-[#163300] bg-[#ffffff] p-2 grid grid-cols-5 grid-rows-5 gap-1 shrink-0">
                          {[
                            1, 1, 1, 0, 1,
                            1, 0, 1, 1, 0,
                            1, 1, 0, 1, 1,
                            0, 1, 1, 0, 1,
                            1, 0, 1, 1, 1,
                          ].map((cell, idx) => (
                            <span
                              key={idx}
                              className={cell ? "bg-[#163300] rounded-[1px]" : ""}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 pt-1">
                      <div className="text-[13px] font-semibold text-[#6a6c6a]">
                        Panel Simulasi Payment Gateway Demo:
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => triggerPaymentAction("simulate_paid")}
                          className="wise-btn wise-btn-lime"
                        >
                          {busy ? "Memproses..." : "Simulasikan Pembayaran Berhasil"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => triggerPaymentAction("create")}
                          className="wise-btn wise-btn-forest"
                        >
                          Buat Kode Tagihan
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => triggerPaymentAction("simulate_failed")}
                          className="wise-btn wise-btn-outline"
                        >
                          Simulasikan Gagal
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => triggerPaymentAction("simulate_expired")}
                          className="wise-btn wise-btn-outline"
                        >
                          Simulasikan Kedaluwarsa
                        </button>
                      </div>
                    </div>
                  </section>
                </>
              )}

              <section className="wise-card p-6 space-y-4">
                <h3 className="text-[18px] font-bold text-[#0e0f0c]">
                  Log Transaksi Pembayaran
                </h3>
                {order.payments.length === 0 ? (
                  <p className="text-[14px] text-[#6a6c6a]">
                    Belum ada percobaan pembayaran tercatat.
                  </p>
                ) : (
                  <div className="overflow-x-auto bg-[#ffffff] rounded-[10px] border border-[#0e0f0c]/10">
                    <table className="w-full text-left text-[13px] border-collapse tabular-nums">
                      <thead>
                        <tr className="border-b border-[#e8ebe6] text-[#6a6c6a]">
                          <th className="p-3 font-semibold">Referensi</th>
                          <th className="p-3 font-semibold">Kanal</th>
                          <th className="p-3 font-semibold">Jumlah</th>
                          <th className="p-3 font-semibold">Status</th>
                          <th className="p-3 font-semibold">Waktu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e8ebe6]">
                        {order.payments.map((p) => (
                          <tr key={p.id}>
                            <td className="p-3 font-medium text-[#0e0f0c]">{p.gatewayRefId}</td>
                            <td className="p-3">{p.metode}</td>
                            <td className="p-3">{formatRupiah(p.jumlah)}</td>
                            <td className="p-3 font-semibold text-[#163300]">{p.status}</td>
                            <td className="p-3">{formatWaktuLengkap(p.waktu)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            <aside className="lg:col-span-5 wise-card p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-[#0e0f0c]/10 pb-3">
                <h2 className="text-[20px] font-bold text-[#0e0f0c]">Detail Tagihan</h2>
                <StatusBadge status={order.status} />
              </div>

              <div className="space-y-2 text-[14px] tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#6a6c6a]">Nomor Pesanan</span>
                  <span className="font-semibold text-[#0e0f0c]">{order.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6a6c6a]">Batas Pembayaran</span>
                  <span>{formatWaktuLengkap(order.paymentExpiresAt)}</span>
                </div>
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
                    <span>Diskon Voucher</span>
                    <span>{formatRupiah(-order.diskon)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-3 border-t border-[#0e0f0c]/12 text-[22px] font-bold text-[#0e0f0c]">
                  <span>Total Tagihan</span>
                  <span className="text-[#163300]">{formatRupiah(order.total)}</span>
                </div>
              </div>

              <div className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/10 p-4 space-y-1.5 text-[14px]">
                <div className="font-bold text-[#0e0f0c] mb-1">
                  Format Pemesanan Tercatat
                </div>
                <div>
                  <span className="text-[#6a6c6a]">Nama Pemesan: </span>
                  <span className="font-medium text-[#0e0f0c]">{order.namaPemesan}</span>
                </div>
                <div>
                  <span className="text-[#6a6c6a]">Outlet Tujuan: </span>
                  <span className="font-medium text-[#0e0f0c]">{order.outletTujuan}</span>
                </div>
                <div>
                  <span className="text-[#6a6c6a]">Detail Pesanan: </span>
                  <span>{order.catatanPesanan}</span>
                </div>
              </div>

              <Link
                href={`/pesanan/${order.orderNumber}`}
                className="wise-btn wise-btn-outline w-full"
              >
                Lihat Halaman Detail Pesanan
              </Link>
            </aside>
          </div>
        )}
      </main>
      <EditorialFooter />
    </div>
  );
}
