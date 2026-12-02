"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, Star } from "lucide-react";
import { formatRupiah, formatTanggal } from "@/lib/format";
import {
  FormatPemesananFields,
  FormatPemesananValue,
} from "@/components/FormatPemesananFields";
import {
  ProductCardData,
  ProductEditorialCard,
} from "@/components/ProductEditorialCard";

interface VariantInfo {
  id: string;
  namaVarian: string;
  sku: string;
  harga: number;
  hargaCoret: number | null;
  stok: number;
  reservedStok: number;
  availableStok: number;
  tierPricingJson: string;
}

interface ReviewInfo {
  id: string;
  rating: number;
  komentar: string;
  balasanAdmin: string | null;
  createdAt: string;
  user: { nama: string };
}

interface ProductDetailProps {
  product: {
    id: string;
    nama: string;
    slug: string;
    sku: string;
    deskripsi: string;
    satuan: string;
    gambar: string;
    isNew: boolean;
    category: { nama: string };
    avgRating: number;
    reviewCount: number;
    variants: VariantInfo[];
    reviews: ReviewInfo[];
  };
  related: ProductCardData[];
}

export function ProductDetailClient({ product, related }: ProductDetailProps) {
  const router = useRouter();
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id || ""
  );
  const [qty, setQty] = useState(1);
  const [formatData, setFormatData] = useState<FormatPemesananValue>({
    namaPemesan: "",
    outletTujuan: "",
    catatanPesanan: `${product.nama} (${product.variants[0]?.namaVarian || ""})`,
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const selectedVariant = useMemo(
    () => product.variants.find((v) => v.id === selectedVariantId) || product.variants[0],
    [product.variants, selectedVariantId]
  );

  const tiers = useMemo(() => {
    try {
      const parsed = JSON.parse(selectedVariant?.tierPricingJson || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [selectedVariant]);

  const activeUnitPrice = useMemo(() => {
    if (!selectedVariant) return 0;
    const sorted = [...tiers].sort((a, b) => b.minQty - a.minQty);
    for (const t of sorted) {
      if (qty >= t.minQty) return t.harga;
    }
    return selectedVariant.harga;
  }, [selectedVariant, tiers, qty]);

  function handleSelectVariant(v: VariantInfo) {
    setSelectedVariantId(v.id);
    setQty(1);
    setFormatData((prev) => ({
      ...prev,
      catatanPesanan: `${product.nama}, ${v.namaVarian}`,
    }));
  }

  async function handleAddToCart(redirectToCheckout = false) {
    if (!selectedVariant) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: selectedVariant.id,
          qty,
          namaPemesan: formatData.namaPemesan || undefined,
          outletTujuan: formatData.outletTujuan || undefined,
          catatanPesanan: formatData.catatanPesanan || undefined,
        }),
      });
      const data = await res.json();

      if (res.status === 401) {
        router.push(`/masuk?next=/produk/${product.slug}`);
        return;
      }

      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "Gagal menambahkan ke keranjang." });
        return;
      }

      setFeedback({
        type: "ok",
        text: "Produk dan catatan format pemesanan berhasil ditambahkan ke keranjang.",
      });
      router.refresh();
      if (redirectToCheckout) {
        router.push("/checkout");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-16">
      <nav className="text-[14px] text-[#6a6c6a] flex items-center gap-2">
        <Link href="/" className="wise-link font-medium">
          Beranda
        </Link>
        <span>/</span>
        <Link href="/katalog" className="wise-link font-medium">
          Katalog
        </Link>
        <span>/</span>
        <span className="text-[#0e0f0c] font-medium">{product.nama}</span>
      </nav>

      {/* Main Two-Column Product Spread */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-14 border-b border-[#e8ebe6]">
        {/* Left: Product Photo + Meta */}
        <div className="lg:col-span-6 space-y-5">
          <div className="aspect-[4/3] w-full rounded-[16px] overflow-hidden bg-[#163300]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.gambar}
              alt={product.nama}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="wise-card p-5 grid grid-cols-3 gap-4 text-[14px]">
            <div>
              <div className="text-[#6a6c6a]">Kategori</div>
              <div className="mt-1 font-semibold text-[#0e0f0c]">
                {product.category.nama}
              </div>
            </div>
            <div>
              <div className="text-[#6a6c6a]">Kode SKU</div>
              <div className="mt-1 font-semibold text-[#0e0f0c] tabular-nums">
                {selectedVariant?.sku || product.sku}
              </div>
            </div>
            <div>
              <div className="text-[#6a6c6a]">Penilaian</div>
              <div className="mt-1 font-semibold text-[#0e0f0c] tabular-nums">
                {product.avgRating > 0
                  ? `${product.avgRating} / 5 (${product.reviewCount})`
                  : "Belum ada"}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Info, Variant Selector, Format Pemesanan */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3 border-b border-[#e8ebe6] pb-5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="wise-heading text-[32px] md:text-[42px] text-[#0e0f0c]">
                {product.nama}
              </h1>
              {product.isNew && (
                <span className="px-2.5 py-1 text-[12px] font-semibold rounded-[6px] bg-[#163300] text-[#9fe870]">
                  Favorit
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="text-[30px] font-bold text-[#163300]">
                {formatRupiah(activeUnitPrice)}
              </span>
              {selectedVariant?.hargaCoret &&
                selectedVariant.hargaCoret > activeUnitPrice && (
                  <span className="text-[18px] line-through text-[#868685]">
                    {formatRupiah(selectedVariant.hargaCoret)}
                  </span>
                )}
            </div>

            <p className="prose-wise text-[16px] leading-[1.55] text-[#454745]">
              {product.deskripsi}
            </p>
          </div>

          {/* Variants */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[14px]">
              <span className="text-[16px] font-bold text-[#0e0f0c]">
                Pilih Varian dan Ukuran
              </span>
              <span className="text-[#6a6c6a] font-medium tabular-nums">
                Tersedia: {selectedVariant?.availableStok ?? 0}{" "}
                {product.satuan === "botol" ? "botol" : "unit"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {product.variants.map((v) => {
                const isSelected = v.id === selectedVariant?.id;
                const soldOut = v.availableStok <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectVariant(v)}
                    className={`text-left p-4 rounded-[10px] border cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#163300] text-[#ffffff] border-[#163300]"
                        : "bg-[#ffffff] text-[#0e0f0c] border-[#868685]/60 hover:border-[#163300] hover:bg-[#e2f6d5]/40"
                    } ${soldOut ? "opacity-55" : ""}`}
                  >
                    <div className="text-[14px] font-semibold leading-[1.3]">
                      {v.namaVarian}
                    </div>
                    <div
                      className={`mt-1.5 text-[13px] flex items-center justify-between tabular-nums ${
                        isSelected ? "text-[#9fe870]" : "text-[#6a6c6a]"
                      }`}
                    >
                      <span>{formatRupiah(v.harga)}</span>
                      <span>
                        {soldOut ? "Stok habis" : `Stok ${v.availableStok}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {tiers.length > 0 && (
              <div className="rounded-[10px] bg-[#e2f6d5] text-[#163300] px-4 py-2.5 text-[13px] font-medium tabular-nums">
                Harga grosir aktif:{" "}
                {tiers
                  .map(
                    (t: { minQty: number; harga: number }) =>
                      `beli minimal ${t.minQty} menjadi ${formatRupiah(t.harga)} per unit`
                  )
                  .join(" · ")}
              </div>
            )}
          </div>

          {/* Quantity */}
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-[14px] font-semibold text-[#0e0f0c]">
              Jumlah Pesanan
            </span>
            <div className="inline-flex items-center bg-[#e8ebe6] rounded-[8px] p-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-1.5 rounded-[6px] text-[13px] font-semibold text-[#163300] hover:bg-[#ffffff] cursor-pointer"
                aria-label="Kurangi jumlah"
              >
                Kurang
              </button>
              <span className="px-4 py-1.5 text-[15px] font-bold text-[#0e0f0c] tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQty((q) =>
                    Math.min(selectedVariant?.availableStok || 1, q + 1)
                  )
                }
                className="px-3.5 py-1.5 rounded-[6px] text-[13px] font-semibold text-[#163300] hover:bg-[#ffffff] cursor-pointer"
                aria-label="Tambah jumlah"
              >
                Tambah
              </button>
            </div>
            <span className="text-[14px] font-semibold text-[#163300] tabular-nums">
              Subtotal: {formatRupiah(activeUnitPrice * qty)}
            </span>
          </div>

          {/* Format Pemesanan */}
          <FormatPemesananFields
            value={formatData}
            onChange={setFormatData}
            title="Isi Format Pemesanan Sekarang (atau Lengkapi di Checkout)"
            required={false}
          />

          {feedback && (
            <div
              role="status"
              className={`rounded-[10px] px-4 py-3 text-[14px] font-medium flex items-center justify-between gap-3 ${
                feedback.type === "ok"
                  ? "bg-[#e2f6d5] text-[#163300]"
                  : "border border-[#cb272f] bg-[#ffffff] text-[#cb272f]"
              }`}
            >
              <span className="flex items-center gap-2">
                {feedback.type === "ok" && <Check className="w-4 h-4 shrink-0" />}
                {feedback.text}
              </span>
              {feedback.type === "ok" && (
                <Link href="/keranjang" className="wise-link shrink-0">
                  Buka Keranjang
                </Link>
              )}
            </div>
          )}

          {/* Wise CTA Pairing: ONE Lime Primary Pill + ONE Outlined Secondary Pill */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={submitting || !selectedVariant || selectedVariant.availableStok <= 0}
              onClick={() => handleAddToCart(true)}
              className="wise-btn wise-btn-lime flex-1 min-w-[220px] py-3.5"
            >
              {submitting ? "Menyimpan..." : "Titip Sekarang dan Checkout"}
            </button>
            <button
              type="button"
              disabled={submitting || !selectedVariant || selectedVariant.availableStok <= 0}
              onClick={() => handleAddToCart(false)}
              className="wise-btn wise-btn-outline flex-1 min-w-[200px] py-3.5"
            >
              Tambah ke Keranjang
            </button>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="space-y-6 pb-14 border-b border-[#e8ebe6]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2 className="wise-heading text-[28px] md:text-[36px] text-[#0e0f0c]">
            Ulasan Pelanggan
          </h2>
          <span className="text-[14px] text-[#6a6c6a] tabular-nums">
            {product.reviewCount} ulasan terverifikasi
          </span>
        </div>

        {product.reviews.length === 0 ? (
          <div className="wise-card p-6 text-[15px] text-[#6a6c6a]">
            Belum ada ulasan untuk produk ini. Pelanggan yang pesanannya telah selesai dapat memberikan rating 1 hingga 5 melalui Riwayat Pesanan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {product.reviews.map((rev) => (
              <article key={rev.id} className="wise-card p-6 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[16px] font-bold text-[#0e0f0c]">
                      {rev.user.nama}
                    </div>
                    <div className="text-[13px] text-[#6a6c6a]">
                      {formatTanggal(rev.createdAt)}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-4 h-4 text-[#163300]"
                        fill={i < rev.rating ? "#163300" : "none"}
                        strokeWidth={1.6}
                      />
                    ))}
                  </div>
                </div>
                <p className="prose-wise text-[15px] leading-[1.55] text-[#454745]">
                  {rev.komentar}
                </p>
                {rev.balasanAdmin && (
                  <div className="rounded-[10px] bg-[#e2f6d5] p-3.5 text-[14px] text-[#163300]">
                    <span className="font-semibold">Balasan Admin: </span>
                    {rev.balasanAdmin}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {related.length > 0 && (
        <section className="space-y-6">
          <h2 className="wise-heading text-[28px] md:text-[36px] text-[#0e0f0c]">
            Produk Terkait
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductEditorialCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
