"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";
import { formatRupiah } from "@/lib/format";

interface CartItemRow {
  id: string;
  qty: number;
  hargaSatuan: number;
  subtotal: number;
  availableStok: number;
  namaPemesan: string | null;
  outletTujuan: string | null;
  catatanPesanan: string | null;
  variant: {
    id: string;
    namaVarian: string;
    sku: string;
    product: {
      nama: string;
      slug: string;
      gambar: string;
      category: { nama: string };
    };
  };
}

export default function KeranjangPage() {
  const [items, setItems] = useState<CartItemRow[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [biayaLayanan, setBiayaLayanan] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [userLoggedIn, setUserLoggedIn] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherPreview, setVoucherPreview] = useState<{
    kode: string;
    estimasiDiskon: number;
  } | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    namaPemesan: "",
    outletTujuan: "",
    catatanPesanan: "",
  });

  async function loadCart() {
    setLoading(true);
    try {
      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      const meData = await meRes.json();
      if (!meData.user) {
        setUserLoggedIn(false);
        setLoading(false);
        return;
      }
      setUserLoggedIn(true);
      const res = await fetch("/api/cart", { cache: "no-store" });
      const data = await res.json();
      setItems(data.items || []);
      setSubtotal(data.subtotal || 0);
      setBiayaLayanan(data.biayaLayanan || 0);
      setTotal(data.total || 0);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCart();
  }, []);

  async function updateQty(id: string, qty: number) {
    setErrorMsg("");
    const res = await fetch(`/api/cart/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qty }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal mengubah jumlah.");
      return;
    }
    loadCart();
  }

  async function removeItem(id: string) {
    await fetch(`/api/cart/items/${id}`, { method: "DELETE" });
    loadCart();
  }

  function startEditFormat(item: CartItemRow) {
    setEditingItemId(item.id);
    setEditDraft({
      namaPemesan: item.namaPemesan || "",
      outletTujuan: item.outletTujuan || "",
      catatanPesanan: item.catatanPesanan || "",
    });
  }

  async function saveItemFormat(id: string) {
    const res = await fetch(`/api/cart/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editDraft),
    });
    if (res.ok) {
      setEditingItemId(null);
      loadCart();
    }
  }

  async function previewVoucher() {
    setErrorMsg("");
    setVoucherPreview(null);
    if (!voucherCode.trim()) return;
    const res = await fetch("/api/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "validate", kode: voucherCode, subtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Voucher tidak valid.");
      return;
    }
    setVoucherPreview({
      kode: data.voucher.kode,
      estimasiDiskon: data.estimasiDiskon,
    });
  }

  const grandTotal = Math.max(0, total - (voucherPreview?.estimasiDiskon || 0));

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <main className="mx-auto max-w-[1200px] px-5 md:px-6 pt-10 space-y-8">
        <div className="wise-dark-card p-7 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="wise-display text-[40px] md:text-[60px] text-[#9fe870]">
            KERANJANG
          </h1>
          <p className="text-[15px] text-[#ffffff]/90 max-w-[42ch]">
            Keranjang tersimpan otomatis pada akun Anda. Setiap item dapat dilengkapi format pemesanan sebelum checkout.
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-[10px] border border-[#cb272f] bg-[#ffffff] px-4 py-3 text-[14px] font-medium text-[#cb272f]">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="wise-card p-10 text-center">Memuat isi keranjang Anda...</div>
        ) : !userLoggedIn ? (
          <div className="wise-card p-10 text-center space-y-4">
            <h2 className="wise-heading text-[26px] text-[#0e0f0c]">
              Masuk untuk Melihat Keranjang Tersimpan
            </h2>
            <p className="text-[15px] text-[#6a6c6a]">
              Keranjang belanja disimpan per akun pelanggan agar tidak hilang saat berpindah perangkat.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link href="/masuk?next=/keranjang" className="wise-btn wise-btn-lime">
                Masuk Pelanggan
              </Link>
              <Link href="/katalog" className="wise-btn wise-btn-outline">
                Jelajahi Katalog
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="wise-card p-12 text-center space-y-4">
            <h2 className="wise-heading text-[26px] text-[#0e0f0c]">
              Keranjang Belanja Masih Kosong
            </h2>
            <p className="text-[15px] text-[#6a6c6a]">
              Pilih biji kopi, kopi kemasan segar, atau perlengkapan seduh di katalog untuk mulai menitip.
            </p>
            <Link href="/katalog" className="wise-btn wise-btn-lime">
              Buka Katalog Kopi
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => (
                <article key={item.id} className="wise-card p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row gap-5">
                    <Link
                      href={`/produk/${item.variant.product.slug}`}
                      className="w-full sm:w-[144px] aspect-[4/3] rounded-[10px] bg-[#163300] shrink-0 overflow-hidden"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.variant.product.gambar}
                        alt={item.variant.product.nama}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link
                            href={`/produk/${item.variant.product.slug}`}
                            className="text-[19px] font-bold text-[#0e0f0c] hover:text-[#163300] hover:underline underline-offset-[3px]"
                          >
                            {item.variant.product.nama}
                          </Link>
                          <div className="text-[13px] text-[#6a6c6a]">
                            {item.variant.namaVarian} · SKU {item.variant.sku}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label="Hapus item"
                          className="w-9 h-9 rounded-[8px] bg-[#ffffff] text-[#6a6c6a] hover:text-[#cb272f] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-[18px] h-[18px]" strokeWidth={2} />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                        <div className="inline-flex items-center bg-[#ffffff] rounded-[8px] p-1 border border-[#0e0f0c]/12">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, Math.max(1, item.qty - 1))}
                            className="px-3 py-1 rounded-[6px] text-[13px] font-semibold text-[#163300] hover:bg-[#e2f6d5] cursor-pointer"
                          >
                            Kurang
                          </button>
                          <span className="px-4 py-1 text-[14px] font-bold text-[#0e0f0c] tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, item.qty + 1)}
                            className="px-3 py-1 rounded-[6px] text-[13px] font-semibold text-[#163300] hover:bg-[#e2f6d5] cursor-pointer"
                          >
                            Tambah
                          </button>
                        </div>

                        <div className="text-right tabular-nums">
                          <div className="text-[12px] text-[#6a6c6a]">
                            {formatRupiah(item.hargaSatuan)} / unit · Tersedia {item.availableStok}
                          </div>
                          <div className="text-[20px] font-bold text-[#0e0f0c]">
                            {formatRupiah(item.subtotal)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Per-item Format Pemesanan */}
                  <div className="border-t border-[#0e0f0c]/10 pt-3">
                    {editingItemId === item.id ? (
                      <div className="space-y-3 bg-[#ffffff] p-4 rounded-[10px] border border-[#0e0f0c]/12">
                        <div className="text-[15px] font-bold text-[#0e0f0c]">
                          Edit Format Pemesanan Khusus Item Ini
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={editDraft.namaPemesan}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, namaPemesan: e.target.value })
                            }
                            placeholder="Nama Pemesan"
                            className="wise-input"
                          />
                          <input
                            type="text"
                            value={editDraft.outletTujuan}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, outletTujuan: e.target.value })
                            }
                            placeholder="Outlet Tujuan"
                            className="wise-input"
                          />
                        </div>
                        <input
                          type="text"
                          value={editDraft.catatanPesanan}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, catatanPesanan: e.target.value })
                          }
                          placeholder="Detail pesanan beserta ukuran jelas"
                          className="wise-input"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => saveItemFormat(item.id)}
                            className="wise-btn wise-btn-forest text-[13px] py-2 px-4"
                          >
                            Simpan Format Item
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItemId(null)}
                            className="wise-btn wise-btn-outline text-[13px] py-2 px-4"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[14px]">
                        <div className="text-[#6a6c6a]">
                          {item.namaPemesan || item.outletTujuan || item.catatanPesanan ? (
                            <span>
                              Format Item:{" "}
                              <strong className="font-semibold text-[#0e0f0c]">
                                {item.namaPemesan || "Belum diisi"}
                              </strong>{" "}
                              · {item.outletTujuan || "Outlet belum diisi"} ·{" "}
                              {item.catatanPesanan || "Detail belum diisi"}
                            </span>
                          ) : (
                            <span>
                              Format pemesanan item belum diisi (akan dilengkapi saat checkout).
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditFormat(item)}
                          className="wise-link text-[13px] shrink-0 self-start sm:self-auto cursor-pointer"
                        >
                          Ubah Format Item
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            <aside className="lg:col-span-4 wise-dark-card p-6 md:p-7 space-y-5">
              <h2 className="text-[22px] font-bold text-[#9fe870] border-b border-[#ffffff]/15 pb-3">
                Ringkasan Belanja
              </h2>

              <div className="space-y-2.5 text-[15px] tabular-nums">
                <div className="flex justify-between text-[#ffffff]/80">
                  <span>Subtotal Produk</span>
                  <span className="text-[#ffffff]">{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#ffffff]/80">
                  <span>Biaya Layanan Titip</span>
                  <span className="text-[#ffffff]">{formatRupiah(biayaLayanan)}</span>
                </div>
                {voucherPreview && (
                  <div className="flex justify-between text-[#9fe870]">
                    <span>Voucher ({voucherPreview.kode})</span>
                    <span>{formatRupiah(-voucherPreview.estimasiDiskon)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-3 border-t border-[#ffffff]/15 text-[22px] font-bold text-[#ffffff]">
                  <span>Estimasi Total</span>
                  <span className="text-[#9fe870]">{formatRupiah(grandTotal)}</span>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#ffffff]/15">
                <label className="block text-[13px] font-medium text-[#ffffff]/85">
                  Cek Kode Voucher (Opsional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                    placeholder="KOPIBARU"
                    className="wise-input uppercase"
                  />
                  <button
                    type="button"
                    onClick={previewVoucher}
                    className="wise-btn bg-[#054d28] text-[#ffffff] hover:bg-[#0b4c72] text-[14px] py-2 px-4 shrink-0"
                  >
                    Cek
                  </button>
                </div>
                <div className="text-[12px] text-[#ffffff]/70">
                  Kode aktif: KOPIBARU, TITIPHEMAT, ARABIKA15
                </div>
              </div>

              <Link
                href={
                  voucherPreview
                    ? `/checkout?voucher=${encodeURIComponent(voucherPreview.kode)}`
                    : "/checkout"
                }
                className="wise-btn wise-btn-lime w-full py-3.5"
              >
                Lanjut ke Checkout
              </Link>
            </aside>
          </div>
        )}
      </main>
      <EditorialFooter />
    </div>
  );
}
