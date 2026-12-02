import Link from "next/link";
import { Star } from "lucide-react";
import { formatRupiah } from "@/lib/format";

export interface ProductCardData {
  id: string;
  nama: string;
  slug: string;
  deskripsi: string;
  gambar: string;
  isNew: boolean;
  category: { nama: string };
  minHarga: number;
  maxHarga: number;
  totalAvailable: number;
  hasLowStock: boolean;
  avgRating: number;
  reviewCount: number;
  variants: Array<{ harga: number; hargaCoret?: number | null }>;
}

export function ProductEditorialCard({
  product,
}: {
  product: ProductCardData;
  elevated?: boolean;
}) {
  const hasDiscount = product.variants.some(
    (v) => v.hargaCoret && v.hargaCoret > v.harga
  );

  return (
    <article className="group flex flex-col justify-between bg-[#f5f7f4] rounded-[10px] overflow-hidden border border-[#0e0f0c]/8 transition-shadow duration-200 hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)]">
      <div>
        <Link href={`/produk/${product.slug}`} className="block relative overflow-hidden">
          <div className="aspect-[4/3] w-full bg-[#e8ebe6] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.gambar}
              alt={product.nama}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {product.isNew && (
              <span className="px-2.5 py-1 text-[12px] font-semibold leading-none rounded-[6px] bg-[#163300] text-[#9fe870]">
                Favorit
              </span>
            )}
            {!product.isNew && hasDiscount && (
              <span className="px-2.5 py-1 text-[12px] font-semibold leading-none rounded-[6px] bg-[#e2f6d5] text-[#163300]">
                Promo
              </span>
            )}
            {product.totalAvailable === 0 && (
              <span className="px-2.5 py-1 text-[12px] font-semibold leading-none rounded-[6px] bg-[#0e0f0c] text-[#ffffff]">
                Habis
              </span>
            )}
          </div>
        </Link>

        <div className="p-5 pb-4">
          <div className="text-[12px] font-semibold text-[#6a6c6a]">
            {product.category.nama}
          </div>

          <Link
            href={`/produk/${product.slug}`}
            className="mt-1 block text-[18px] font-bold leading-[1.3] tracking-[-0.015em] text-[#0e0f0c] group-hover:text-[#163300] group-hover:underline underline-offset-[3px]"
          >
            {product.nama}
          </Link>

          <p className="mt-1.5 text-[14px] leading-[1.5] text-[#454745] line-clamp-2">
            {product.deskripsi}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-3 border-t border-[#0e0f0c]/8 flex items-center justify-between gap-2 tabular-nums">
        <div className="text-[17px] font-bold text-[#0e0f0c]">
          {product.minHarga === product.maxHarga
            ? formatRupiah(product.minHarga)
            : `Mulai ${formatRupiah(product.minHarga)}`}
        </div>

        <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#454745]">
          <Star
            className="w-4 h-4 text-[#163300]"
            fill={product.avgRating > 0 ? "#163300" : "none"}
            strokeWidth={2}
          />
          <span>
            {product.avgRating > 0
              ? `${product.avgRating} (${product.reviewCount})`
              : "Baru"}
          </span>
        </div>
      </div>
    </article>
  );
}
