import Link from "next/link";
import { CheckCircle2, ClipboardCheck, Coffee, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { computeAvailableStock } from "@/lib/order-state";
import { formatRupiah } from "@/lib/format";
import { OUTLET_SUGGESTIONS } from "@/lib/constants";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";
import { ProductEditorialCard } from "@/components/ProductEditorialCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, vouchers] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null, status: "AKTIF" },
      include: {
        category: true,
        variants: { orderBy: { harga: "asc" } },
        reviews: { where: { status: "TAMPIL" }, select: { rating: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 6,
    }),
    prisma.voucher.findMany({
      where: { status: "AKTIF", berlakuSampai: { gte: new Date() } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  const enriched = products.map((p) => {
    const minHarga = p.variants.length > 0 ? Math.min(...p.variants.map((v) => v.harga)) : 0;
    const maxHarga = p.variants.length > 0 ? Math.max(...p.variants.map((v) => v.harga)) : 0;
    const totalAvailable = p.variants.reduce(
      (s, v) => s + computeAvailableStock(v.stok, v.reservedStok),
      0
    );
    const hasLowStock = p.variants.some(
      (v) => computeAvailableStock(v.stok, v.reservedStok) <= v.lowStockThreshold
    );
    const reviewCount = p.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Number((p.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount).toFixed(1))
        : 0;
    return {
      ...p,
      minHarga,
      maxHarga,
      totalAvailable,
      hasLowStock,
      avgRating,
      reviewCount,
    };
  });

  const cafeBrands = [
    { name: "Kopi Kenangan", desc: "Kopi Kenangan Mantan, Spanish Latte, Literan", slug: "kopi_kenangan" },
    { name: "Fore Coffee", desc: "Butterscotch Sea Salt Latte, Matcha Fusion", slug: "fore_coffee" },
    { name: "Tomoro Coffee", desc: "Aren Latte Signature, Oatside Series", slug: "tomoro_coffee" },
    { name: "Toko Kopi Tuku", desc: "Es Kopi Susu Tetangga, Tukuliter", slug: "toko_kopi_tuku" },
    { name: "Starbucks", desc: "Caramel Macchiato Iced, Tall hingga Venti", slug: "starbucks" },
  ];

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />

      <main className="space-y-20 pt-14 md:pt-20">
        {/* Hero Section: Exact Wise Centered Rhythm (Big Block Headline + Subtitle + Single Lime Pill + Text Link + Bright Hero Shot) */}
        <section className="mx-auto max-w-[1200px] px-5 md:px-6 text-center space-y-7">
          <h1 className="wise-display text-[clamp(44px,7.2vw,92px)] text-[#0e0f0c] max-w-[16ch] mx-auto">
            TITIP KOPI KAFE, LANGSUNG KE OUTLET.
          </h1>

          <p className="prose-wise mx-auto text-[18px] leading-[1.55] text-[#454745] max-w-[54ch]">
            Pesan menu favorit dari Kopi Kenangan, Fore Coffee, Tomoro, Tuku, hingga Starbucks tanpa perlu antre. Lengkapi format pemesanan Anda, bayar instan, lalu ambil langsung di outlet tujuan.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-7 pt-2">
            <Link
              href="/katalog"
              className="wise-btn wise-btn-pill wise-btn-lime text-[16px] py-3.5 px-8"
            >
              Pesan Kopi Sekarang
            </Link>
            <Link href="/katalog" className="wise-link text-[16px]">
              Lihat Daftar Menu
            </Link>
          </div>

          <div className="pt-8">
            <div className="w-full max-w-[1040px] mx-auto rounded-[12px] overflow-hidden bg-[#f5f7f4] aspect-[16/9]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-cafe-drinks.jpg"
                alt="Pilihan minuman kopi susu gula aren, butterscotch latte, dan matcha espresso kafe"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Three-Column Feature Row: Flat Crisp Icons, Zero Circular Borders */}
        <section id="cara-titip" className="mx-auto max-w-[1200px] px-5 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 py-10 border-y border-[#e8ebe6]">
            <div className="space-y-3">
              <Coffee className="w-7 h-7 text-[#163300]" strokeWidth={1.9} />
              <h2 className="text-[18px] font-bold text-[#0e0f0c] pt-1">
                Menu Kafe Populer Lengkap
              </h2>
              <p className="text-[15px] leading-[1.55] text-[#6a6c6a]">
                Pilih ukuran gelas, tingkat es, gula aren, maupun oat milk dari gerai kopi favorit dalam satu pesanan praktis.
              </p>
            </div>

            <div className="space-y-3">
              <ClipboardCheck className="w-7 h-7 text-[#163300]" strokeWidth={1.9} />
              <h2 className="text-[18px] font-bold text-[#0e0f0c] pt-1">
                Format Pemesanan Tervalidasi
              </h2>
              <p className="text-[15px] leading-[1.55] text-[#6a6c6a]">
                Setiap transaksi wajib mencatat Nama Pemesan, Outlet Tujuan, dan Detail Pesanan agar tidak ada kesalahan orderan.
              </p>
            </div>

            <div className="space-y-3">
              <MapPin className="w-7 h-7 text-[#163300]" strokeWidth={1.9} />
              <h2 className="text-[18px] font-bold text-[#0e0f0c] pt-1">
                Dititipkan ke Outlet Pilihan
              </h2>
              <p className="text-[15px] leading-[1.55] text-[#6a6c6a]">
                Tanpa ongkos kirim ekspedisi maupun resi. Pantau 11 tahap status pesanan secara langsung hingga tiba di outlet.
              </p>
            </div>
          </div>
        </section>

        {/* Curated Cafe Menu Grid */}
        <section className="mx-auto max-w-[1200px] px-5 md:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <h2 className="wise-heading text-[32px] md:text-[42px] text-[#0e0f0c]">
              Menu Kafe Paling Banyak Dititip
            </h2>
            <Link href="/katalog" className="wise-link text-[15px]">
              Jelajahi Semua Menu ({enriched.length}+ Minuman)
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enriched.map((product) => (
              <ProductEditorialCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Dark Section Card: Forest Ink #163300, Crisp 16px Radius */}
        <section className="mx-auto max-w-[1200px] px-5 md:px-6">
          <div className="wise-dark-card p-8 md:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="wise-display text-[36px] md:text-[50px] text-[#9fe870]">
                FORMAT JELAS. BEBAS SALAH ORDER.
              </h2>
              <p className="text-[16px] leading-[1.55] text-[#ffffff]/90 max-w-[46ch]">
                Setiap pesanan kopi kafe diperiksa ulang oleh admin sebelum dibelikan. Begitu selesai diracik dan dikemas dingin, status berubah menjadi Dititipkan ke Outlet.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-6">
                <Link
                  href="/katalog"
                  className="wise-btn wise-btn-pill wise-btn-lime px-7 py-3"
                >
                  Mulai Titip Kopi
                </Link>
                <Link
                  href="/pesanan"
                  className="text-[#9fe870] font-semibold underline underline-offset-[4px] hover:opacity-85 text-[15px]"
                >
                  Lacak Pesanan Anda
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 bg-[#ffffff] text-[#454745] rounded-[10px] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#e8ebe6] pb-3">
                <span className="text-[15px] font-bold text-[#0e0f0c]">
                  Contoh Format Pemesanan Wajib
                </span>
                <span className="px-2.5 py-1 rounded-[6px] bg-[#e2f6d5] text-[#163300] text-[12px] font-semibold">
                  Tervalidasi
                </span>
              </div>

              <div className="space-y-3 text-[14px]">
                <div className="rounded-[8px] bg-[#f5f7f4] px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[12px] text-[#6a6c6a]">1. Nama Pemesan</div>
                    <div className="font-semibold text-[#0e0f0c]">Budi Santoso</div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-[#163300] shrink-0" />
                </div>

                <div className="rounded-[8px] bg-[#f5f7f4] px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[12px] text-[#6a6c6a]">2. Outlet Tujuan</div>
                    <div className="font-semibold text-[#0e0f0c]">
                      Kopi Kenangan Grand Indonesia, Jakarta Pusat
                    </div>
                  </div>
                  <Link
                    href="/checkout"
                    className="text-[13px] font-semibold text-[#163300] underline underline-offset-[3px] shrink-0"
                  >
                    Ubah
                  </Link>
                </div>

                <div className="rounded-[8px] bg-[#f5f7f4] px-4 py-3">
                  <div className="text-[12px] text-[#6a6c6a]">
                    3. Detail Pesanan dengan Ukuran Jelas
                  </div>
                  <div className="font-semibold text-[#0e0f0c]">
                    Kopi Kenangan Mantan Regular Dingin 2 cup, sedikit es
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Brand Kafe Populer & Voucher Band */}
        <section id="brand-populer" className="bg-[#e8ebe6] py-16">
          <div className="mx-auto max-w-[1200px] px-5 md:px-6 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-[56ch]">
                <h2 className="wise-heading text-[30px] md:text-[38px] text-[#0e0f0c]">
                  Brand Kafe dan Outlet Populer
                </h2>
                <p className="text-[15px] text-[#454745]">
                  Tersedia layanan titip beli untuk gerai kopi favorit di pusat perkantoran dan pusat perbelanjaan Jakarta.
                </p>
              </div>
              <Link href="/katalog" className="wise-link text-[15px]">
                Filter Berdasarkan Brand
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {cafeBrands.map((brand) => (
                <Link
                  key={brand.name}
                  href={`/katalog`}
                  className="group bg-[#ffffff] rounded-[10px] p-5 border border-[#0e0f0c]/8 hover:border-[#163300] transition-colors space-y-2"
                >
                  <div className="text-[17px] font-bold text-[#163300] group-hover:underline underline-offset-[3px]">
                    {brand.name}
                  </div>
                  <p className="text-[13px] leading-[1.45] text-[#6a6c6a]">
                    {brand.desc}
                  </p>
                </Link>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[#0e0f0c]/10 items-start">
              <div className="lg:col-span-5 space-y-2">
                <h3 className="text-[20px] font-bold text-[#0e0f0c]">
                  Titik Outlet Penitipan Aktif
                </h3>
                <ul className="space-y-1.5 text-[14px] text-[#454745]">
                  {OUTLET_SUGGESTIONS.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              </div>

              {vouchers.length > 0 && (
                <div className="lg:col-span-7 space-y-3">
                  <h3 className="text-[20px] font-bold text-[#0e0f0c]">
                    Kode Voucher Aktif Hari Ini
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {vouchers.map((v) => (
                      <div
                        key={v.id}
                        className="bg-[#ffffff] rounded-[10px] p-4 border border-[#0e0f0c]/10 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[16px] font-bold text-[#0e0f0c]">
                            {v.kode}
                          </span>
                          <span className="px-2 py-0.5 rounded-[5px] bg-[#163300] text-[#9fe870] text-[12px] font-bold tabular-nums">
                            {v.jenisDiskon === "PERSENTASE"
                              ? `${v.nilai}%`
                              : formatRupiah(v.nilai)}
                          </span>
                        </div>
                        <div className="text-[12px] text-[#6a6c6a] tabular-nums">
                          Min. {formatRupiah(v.minPembelian)} · Sisa{" "}
                          {Math.max(0, v.kuota - v.terpakai)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <EditorialFooter />
    </div>
  );
}
