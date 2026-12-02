"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";
import {
  FormatPemesananFields,
  FormatPemesananValue,
} from "@/components/FormatPemesananFields";
import { formatRupiah } from "@/lib/format";

interface CheckoutItem {
  id: string;
  qty: number;
  hargaSatuan: number;
  subtotal: number;
  namaPemesan: string | null;
  outletTujuan: string | null;
  catatanPesanan: string | null;
  variant: {
    namaVarian: string;
    sku: string;
    product: { nama: string };
  };
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialVoucher = searchParams.get("voucher") || "";

  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [biayaLayanan, setBiayaLayanan] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedOutlets, setSavedOutlets] = useState<
    Array<{ id: string; label: string; outlet: string; catatan: string }>
  >([]);

  const [formatData, setFormatData] = useState<FormatPemesananValue>({
    namaPemesan: "",
    outletTujuan: "",
    catatanPesanan: "",
  });

  const [voucherCode, setVoucherCode] = useState(initialVoucher);
  const [appliedVoucher, setAppliedVoucher] = useState<{
    kode: string;
    estimasiDiskon: number;
  } | null>(null);

  useEffect(() => {
    async function init() {
      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/masuk?next=/checkout");
        return;
      }

      try {
        const addrs = JSON.parse(meData.user.alamatJson || "[]");
        if (Array.isArray(addrs)) setSavedOutlets(addrs);
      } catch {}

      const cartRes = await fetch("/api/cart", { cache: "no-store" });
      const cartData = await cartRes.json();
      const loadedItems: CheckoutItem[] = cartData.items || [];
      setItems(loadedItems);
      setSubtotal(cartData.subtotal || 0);
      setBiayaLayanan(cartData.biayaLayanan || 0);

      const first = loadedItems[0];
      const autoSummary = loadedItems
        .map((i) => `${i.variant.product.nama} (${i.variant.namaVarian}) x${i.qty}`)
        .join(", ");

      setFormatData({
        namaPemesan: first?.namaPemesan || meData.user.nama || "",
        outletTujuan: first?.outletTujuan || "",
        catatanPesanan: first?.catatanPesanan || autoSummary,
      });

      if (initialVoucher && cartData.subtotal > 0) {
        const vRes = await fetch("/api/vouchers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "validate",
            kode: initialVoucher,
            subtotal: cartData.subtotal,
          }),
        });
        const vData = await vRes.json();
        if (vRes.ok) {
          setAppliedVoucher({
            kode: vData.voucher.kode,
            estimasiDiskon: vData.estimasiDiskon,
          });
        }
      }

      setLoading(false);
    }
    init();
  }, [router, initialVoucher]);

  async function applyVoucher() {
    setErrorMsg("");
    setAppliedVoucher(null);
    if (!voucherCode.trim()) return;
    const res = await fetch("/api/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "validate", kode: voucherCode, subtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Kode voucher tidak dapat digunakan.");
      return;
    }
    setAppliedVoucher({
      kode: data.voucher.kode,
      estimasiDiskon: data.estimasiDiskon,
    });
  }

  async function handleConfirmCheckout(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (
      formatData.namaPemesan.trim().length < 2 ||
      formatData.outletTujuan.trim().length < 2 ||
      formatData.catatanPesanan.trim().length < 4
    ) {
      setErrorMsg(
        "Ketiga kolom Format Pemesanan (Nama Pemesan, Outlet Tujuan, dan Detail Pesanan beserta ukuran jelas) wajib diisi lengkap sebelum melanjutkan pembayaran."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaPemesan: formatData.namaPemesan,
          outletTujuan: formatData.outletTujuan,
          catatanPesanan: formatData.catatanPesanan,
          voucherCode: appliedVoucher?.kode || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Checkout gagal diproses.");
        return;
      }
      router.push(`/pembayaran/${data.order.orderNumber}`);
    } finally {
      setSubmitting(false);
    }
  }

  const diskon = appliedVoucher?.estimasiDiskon || 0;
  const total = Math.max(0, subtotal + biayaLayanan - diskon);

  return (
    <main className="mx-auto max-w-[1200px] px-5 md:px-6 pt-10 space-y-8">
      <div className="wise-dark-card p-7 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <h1 className="wise-display text-[40px] md:text-[60px] text-[#9fe870]">
          CHECKOUT
        </h1>
        <p className="text-[15px] text-[#ffffff]/90 max-w-[44ch]">
          Pastikan Nama Pemesan, Outlet Tujuan, dan Detail Pesanan terisi lengkap. Setelah konfirmasi, stok direservasi otomatis untuk Anda.
        </p>
      </div>

      {loading ? (
        <div className="wise-card p-10 text-center">Menyiapkan formulir checkout...</div>
      ) : items.length === 0 ? (
        <div className="wise-card p-10 text-center space-y-4">
          <h2 className="wise-heading text-[26px] text-[#0e0f0c]">
            Tidak Ada Item untuk Checkout
          </h2>
          <Link href="/katalog" className="wise-btn wise-btn-lime">
            Kembali ke Katalog
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleConfirmCheckout}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-7 space-y-6">
            {savedOutlets.length > 0 && (
              <div className="rounded-[10px] bg-[#e2f6d5] p-5 space-y-3">
                <div className="text-[15px] font-bold text-[#163300]">
                  Pilih Cepat dari Outlet Tersimpan
                </div>
                <div className="flex flex-wrap gap-2">
                  {savedOutlets.map((saved) => (
                    <button
                      key={saved.id}
                      type="button"
                      onClick={() =>
                        setFormatData((prev) => ({
                          ...prev,
                          outletTujuan: saved.outlet,
                        }))
                      }
                      className="wise-btn wise-btn-outline text-[13px] py-1.5 px-4"
                    >
                      {saved.label}: {saved.outlet}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <FormatPemesananFields
              value={formatData}
              onChange={setFormatData}
              required
              errorText={errorMsg}
            />

            <div className="wise-card p-6 space-y-3">
              <h3 className="text-[18px] font-bold text-[#0e0f0c]">
                Daftar Produk Dipesan
              </h3>
              <div className="divide-y divide-[#0e0f0c]/10">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex items-baseline justify-between gap-4 text-[15px] tabular-nums"
                  >
                    <div>
                      <div className="font-semibold text-[#0e0f0c]">
                        {item.variant.product.nama} ({item.variant.namaVarian})
                      </div>
                      <div className="text-[13px] text-[#6a6c6a]">
                        {item.qty} x {formatRupiah(item.hargaSatuan)}
                      </div>
                    </div>
                    <div className="font-bold text-[#0e0f0c] shrink-0">
                      {formatRupiah(item.subtotal)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-5 wise-dark-card p-6 md:p-7 space-y-5">
            <h2 className="text-[22px] font-bold text-[#9fe870] border-b border-[#ffffff]/15 pb-3">
              Konfirmasi Pesanan
            </h2>

            <div className="space-y-2">
              <label className="block text-[13px] font-medium text-[#ffffff]/85">
                Kode Voucher Diskon
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="KOPIBARU / TITIPHEMAT"
                  className="wise-input uppercase"
                />
                <button
                  type="button"
                  onClick={applyVoucher}
                  className="wise-btn bg-[#054d28] text-[#ffffff] hover:bg-[#0b4c72] text-[14px] py-2 px-4 shrink-0"
                >
                  Terapkan
                </button>
              </div>
            </div>

            <div className="space-y-2.5 text-[15px] tabular-nums border-t border-[#ffffff]/15 pt-4">
              <div className="flex justify-between text-[#ffffff]/80">
                <span>Subtotal Produk</span>
                <span className="text-[#ffffff]">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#ffffff]/80">
                <span>Biaya Layanan Titip</span>
                <span className="text-[#ffffff]">{formatRupiah(biayaLayanan)}</span>
              </div>
              {appliedVoucher && (
                <div className="flex justify-between text-[#9fe870]">
                  <span>Potongan ({appliedVoucher.kode})</span>
                  <span>{formatRupiah(-diskon)}</span>
                </div>
              )}
              <div className="flex justify-between pt-3 border-t border-[#ffffff]/15 text-[24px] font-bold text-[#ffffff]">
                <span>Total</span>
                <span className="text-[#9fe870]">{formatRupiah(total)}</span>
              </div>
            </div>

            <div className="rounded-[10px] bg-[#054d28] p-4 text-[13px] leading-[1.45] text-[#ffffff]/90">
              Stok akan langsung direservasi dan pesanan tercatat dengan status Menunggu Pembayaran tanpa biaya ekspedisi.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="wise-btn wise-btn-lime w-full text-[16px] py-3.5"
            >
              {submitting
                ? "Membuat Pesanan dan Mereservasi Stok..."
                : "Buat Pesanan dan Lanjut Bayar"}
            </button>
          </aside>
        </form>
      )}
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1200px] px-5 py-16 text-center">
            Memuat checkout...
          </div>
        }
      >
        <CheckoutContent />
      </Suspense>
      <EditorialFooter />
    </div>
  );
}
