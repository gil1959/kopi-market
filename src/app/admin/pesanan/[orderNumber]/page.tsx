"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import {
  ALLOWED_ADMIN_TRANSITIONS,
  ORDER_STATUS_META,
  OrderStatusKey,
} from "@/lib/constants";
import { formatRupiah, formatWaktuLengkap } from "@/lib/format";

interface AdminOrderDetail {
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
  catatanAdmin: string | null;
  cancelReason: string | null;
  createdAt: string;
  user: { nama: string; email: string; noHp: string };
  items: Array<{
    id: string;
    productName: string;
    variantName: string;
    sku: string;
    qty: number;
    hargaSatuan: number;
    subtotal: number;
  }>;
  payments: Array<{
    id: string;
    metode: string;
    gatewayRefId: string;
    jumlah: number;
    status: string;
    catatan: string | null;
    waktu: string;
  }>;
  statusHistory: Array<{
    id: string;
    status: string;
    keterangan: string;
    actorType: string;
    actorName: string;
    waktu: string;
  }>;
  formatLogs: Array<{
    id: string;
    oldFormatJson: string;
    newFormatJson: string;
    adminName: string;
    alasan: string;
    waktu: string;
  }>;
}

export default function AdminOrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = params.orderNumber;

  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [targetStatus, setTargetStatus] = useState<string>("");
  const [statusNote, setStatusNote] = useState("");
  const [internalNote, setInternalNote] = useState("");

  const [formatDraft, setFormatDraft] = useState({
    namaPemesan: "",
    outletTujuan: "",
    catatanPesanan: "",
    alasan: "",
  });

  const loadOrder = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/orders/${orderNumber}`, { cache: "no-store" });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrder(data.order);
      setInternalNote(data.order.catatanAdmin || "");
      setFormatDraft({
        namaPemesan: data.order.namaPemesan,
        outletTujuan: data.order.outletTujuan,
        catatanPesanan: data.order.catatanPesanan,
        alasan: "",
      });
      const nextAllowed =
        ALLOWED_ADMIN_TRANSITIONS[data.order.status as OrderStatusKey] || [];
      setTargetStatus(nextAllowed[0] || "");
    } else {
      setErrorMsg(data.error || "Pesanan tidak ditemukan.");
    }
    setLoading(false);
  }, [orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!targetStatus) return;
    setBusy(true);
    setErrorMsg("");
    setNotice("");
    try {
      const res = await fetch(`/api/orders/${orderNumber}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          keterangan:
            statusNote.trim() ||
            `Status diperbarui menjadi ${
              ORDER_STATUS_META[targetStatus as OrderStatusKey]?.label || targetStatus
            }.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memperbarui status.");
        return;
      }
      setNotice("Status pesanan berhasil diperbarui dan notifikasi telah dikirim ke pelanggan.");
      setStatusNote("");
      await loadOrder();
    } finally {
      setBusy(false);
    }
  }

  async function handleManualPaymentConfirm() {
    setBusy(true);
    setErrorMsg("");
    setNotice("");
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "manual_confirm",
          orderNumber,
          catatan: "Konfirmasi transfer manual oleh admin melalui panel pesanan",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mengonfirmasi pembayaran manual.");
        return;
      }
      setNotice("Pembayaran manual berhasil dikonfirmasi dan stok dikurangi secara permanen.");
      await loadOrder();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveFormat(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setNotice("");
    try {
      const res = await fetch(`/api/orders/${orderNumber}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_format",
          ...formatDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memperbarui format pemesanan.");
        return;
      }
      setNotice("Format pemesanan diperbarui dan perubahan tercatat pada log audit.");
      await loadOrder();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveInternalNote() {
    setBusy(true);
    const res = await fetch(`/api/orders/${orderNumber}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_note", catatanAdmin: internalNote }),
    });
    if (res.ok) {
      setNotice("Catatan internal admin tersimpan.");
      await loadOrder();
    }
    setBusy(false);
  }

  const allowedNext = order ? ALLOWED_ADMIN_TRANSITIONS[order.status] || [] : [];

  return (
    <AdminShell
      title={`PESANAN ${orderNumber}`}
      subtitle="Kelola status pesanan, konfirmasi pembayaran manual, perbaikan format pemesanan outlet, dan cetak invoice."
    >
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/pesanan" className="wise-link text-[14px]">
          Kembali ke Daftar Pesanan
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="wise-btn wise-btn-outline text-[13px] py-2 px-4"
        >
          <Printer className="w-4 h-4" />
          Cetak Invoice
        </button>
      </div>

      {notice && (
        <div className="no-print rounded-[10px] bg-[#e2f6d5] text-[#163300] px-4 py-3 text-[14px] font-medium">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="no-print rounded-[10px] border border-[#cb272f] bg-[#ffffff] px-4 py-3 text-[14px] font-medium text-[#cb272f]">
          {errorMsg}
        </div>
      )}

      {loading || !order ? (
        <div className="wise-card p-10 text-center">Memuat data pesanan...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <section className="no-print wise-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-[#0e0f0c]/10 pb-3">
                <h2 className="text-[19px] font-bold text-[#0e0f0c]">
                  Kontrol Status Pesanan
                </h2>
                <StatusBadge status={order.status} />
              </div>

              {order.status === "MENUNGGU_PEMBAYARAN" && (
                <div className="rounded-[10px] bg-[#e2f6d5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-[14px] font-medium text-[#163300]">
                    Konfirmasi Pembayaran Manual (fallback transfer langsung):
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleManualPaymentConfirm}
                    className="wise-btn wise-btn-forest text-[13px] py-2 px-4 shrink-0"
                  >
                    Konfirmasi Pembayaran Manual
                  </button>
                </div>
              )}

              {allowedNext.length > 0 ? (
                <form onSubmit={handleStatusUpdate} className="space-y-3">
                  <div>
                    <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                      Ubah ke Status Berikutnya
                    </label>
                    <select
                      value={targetStatus}
                      onChange={(e) => setTargetStatus(e.target.value)}
                      className="wise-input"
                    >
                      {allowedNext.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                      Keterangan / Alasan Perubahan
                    </label>
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Contoh: Pesanan diserahkan ke konter Outlet Kemang pukul 14.00 WIB"
                      className="wise-input"
                      required={targetStatus === "DIBATALKAN"}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="wise-btn wise-btn-lime"
                  >
                    Simpan Perubahan Status
                  </button>
                </form>
              ) : (
                <p className="text-[14px] text-[#6a6c6a]">
                  Pesanan berada pada status akhir ({ORDER_STATUS_META[order.status].label}).
                </p>
              )}
            </section>

            <section className="wise-card p-6 space-y-4">
              <h2 className="text-[19px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                Format Pemesanan Outlet (Dapat Dikoreksi Admin)
              </h2>
              <form onSubmit={handleSaveFormat} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                      Nama Pemesan
                    </label>
                    <input
                      type="text"
                      value={formatDraft.namaPemesan}
                      onChange={(e) =>
                        setFormatDraft({ ...formatDraft, namaPemesan: e.target.value })
                      }
                      className="wise-input"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                      Outlet Tujuan
                    </label>
                    <input
                      type="text"
                      value={formatDraft.outletTujuan}
                      onChange={(e) =>
                        setFormatDraft({ ...formatDraft, outletTujuan: e.target.value })
                      }
                      className="wise-input"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Detail Pesanan
                  </label>
                  <textarea
                    rows={2}
                    value={formatDraft.catatanPesanan}
                    onChange={(e) =>
                      setFormatDraft({ ...formatDraft, catatanPesanan: e.target.value })
                    }
                    className="wise-input"
                    required
                  />
                </div>
                <div className="no-print">
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Alasan Koreksi Format (Tercatat pada Audit Log)
                  </label>
                  <input
                    type="text"
                    value={formatDraft.alasan}
                    onChange={(e) =>
                      setFormatDraft({ ...formatDraft, alasan: e.target.value })
                    }
                    placeholder="Misal: Pelanggan mengonfirmasi pindah ke Outlet Senopati"
                    className="wise-input"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="no-print wise-btn wise-btn-outline text-[14px]"
                >
                  Perbarui Format Pemesanan
                </button>
              </form>

              {order.formatLogs.length > 0 && (
                <div className="border-t border-[#0e0f0c]/10 pt-3 space-y-2 text-[13px]">
                  <div className="font-bold text-[#0e0f0c]">
                    Riwayat Koreksi Format Pemesanan:
                  </div>
                  {order.formatLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/8 p-3"
                    >
                      <div className="text-[#6a6c6a] tabular-nums">
                        {formatWaktuLengkap(log.waktu)} · oleh {log.adminName}
                      </div>
                      <div className="mt-1 text-[#0e0f0c]">{log.alasan}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="wise-card p-6 space-y-4">
              <h2 className="text-[19px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                Item Pesanan dan Ringkasan Nilai
              </h2>
              <div className="text-[13px] text-[#6a6c6a]">
                Pelanggan: {order.user.nama} ({order.user.email} · {order.user.noHp})
              </div>
              <div className="divide-y divide-[#0e0f0c]/10 text-[14px] tabular-nums">
                {order.items.map((item) => (
                  <div key={item.id} className="py-3 flex justify-between gap-4">
                    <div>
                      <div className="font-semibold text-[#0e0f0c]">
                        {item.productName}
                      </div>
                      <div className="text-[#6a6c6a]">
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
              <div className="border-t border-[#0e0f0c]/15 pt-3 space-y-1 text-[14px] tabular-nums">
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
          </div>

          <div className="lg:col-span-5 space-y-6">
            <section className="no-print wise-card p-6 space-y-3">
              <h2 className="text-[18px] font-bold text-[#0e0f0c]">
                Catatan Internal Admin
              </h2>
              <textarea
                rows={3}
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                placeholder="Catatan internal pengemasan atau koordinasi outlet..."
                className="wise-input"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveInternalNote}
                className="wise-btn wise-btn-outline text-[13px] py-2 px-4"
              >
                Simpan Catatan Internal
              </button>
            </section>

            <section className="wise-card p-6 space-y-3">
              <h2 className="text-[18px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                Log Pembayaran
              </h2>
              {order.payments.length === 0 ? (
                <p className="text-[14px] text-[#6a6c6a]">Belum ada log pembayaran.</p>
              ) : (
                <div className="space-y-3 text-[13px] tabular-nums">
                  {order.payments.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/8 p-3.5 space-y-1"
                    >
                      <div className="flex justify-between font-semibold text-[#0e0f0c]">
                        <span>{p.metode}</span>
                        <span className="text-[#163300]">{p.status}</span>
                      </div>
                      <div className="text-[#6a6c6a]">
                        Ref: {p.gatewayRefId} · {formatRupiah(p.jumlah)}
                      </div>
                      <div className="text-[#6a6c6a]">{formatWaktuLengkap(p.waktu)}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="wise-card p-6 space-y-4">
              <h2 className="text-[18px] font-bold text-[#0e0f0c] border-b border-[#0e0f0c]/10 pb-2">
                Riwayat Status (Audit Trail)
              </h2>
              <ol className="space-y-3 text-[14px]">
                {order.statusHistory.map((h) => (
                  <li
                    key={h.id}
                    className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/8 p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={h.status} />
                      <span className="text-[12px] text-[#6a6c6a] tabular-nums">
                        {formatWaktuLengkap(h.waktu)}
                      </span>
                    </div>
                    <div className="text-[#0e0f0c]">{h.keterangan}</div>
                    <div className="text-[12px] text-[#6a6c6a]">
                      {h.actorName} ({h.actorType})
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
