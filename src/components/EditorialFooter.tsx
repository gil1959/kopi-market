import Link from "next/link";

export function EditorialFooter() {
  return (
    <footer className="no-print bg-[#163300] text-[#ffffff] mt-20">
      <div className="mx-auto max-w-[1200px] px-5 md:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 4H21L17.5 10H9.5L8 13H15.5L13 19H3L6.5 13H3.5L7 7H3V4Z"
                fill="#9fe870"
              />
            </svg>
            <span className="font-black text-[22px] tracking-[-0.04em] uppercase text-[#ffffff]">
              TITIPKOPI
            </span>
          </div>
          <p className="prose-wise text-[15px] leading-[1.55] text-[#ffffff]/80">
            Layanan jasa titip beli minuman kopi kafe favorit yang dikelola satu pengelola resmi. Pesanan dicatat melalui format pemesanan wajib dan dititipkan langsung ke outlet tujuan Anda tanpa nomor resi ekspedisi.
          </p>
          <div className="text-[13px] text-[#9fe870] font-medium">
            Jakarta, Indonesia · Edisi 2026
          </div>
        </div>

        <div className="md:col-span-4 space-y-3">
          <div className="text-[14px] font-bold text-[#9fe870] uppercase tracking-[0.04em]">
            Pelanggan
          </div>
          <ul className="space-y-2.5 text-[15px]">
            <li>
              <Link href="/katalog" className="text-[#ffffff]/90 hover:text-[#9fe870] transition-colors">
                Katalog Kopi Pilihan
              </Link>
            </li>
            <li>
              <Link href="/keranjang" className="text-[#ffffff]/90 hover:text-[#9fe870] transition-colors">
                Keranjang Belanja
              </Link>
            </li>
            <li>
              <Link href="/pesanan" className="text-[#ffffff]/90 hover:text-[#9fe870] transition-colors">
                Lacak dan Riwayat Pesanan
              </Link>
            </li>
            <li>
              <Link href="/akun" className="text-[#ffffff]/90 hover:text-[#9fe870] transition-colors">
                Profil dan Notifikasi
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <div className="text-[14px] font-bold text-[#9fe870] uppercase tracking-[0.04em]">
            Pengelola dan Akses
          </div>
          <ul className="space-y-2.5 text-[15px]">
            <li>
              <Link href="/admin/masuk" className="text-[#ffffff]/90 hover:text-[#9fe870] transition-colors">
                Login Admin Demo
              </Link>
            </li>
            <li>
              <Link href="/admin" className="text-[#ffffff]/90 hover:text-[#9fe870] transition-colors">
                Dashboard Pengelola
              </Link>
            </li>
            <li>
              <Link href="/masuk" className="text-[#ffffff]/90 hover:text-[#9fe870] transition-colors">
                Masuk Pelanggan
              </Link>
            </li>
            <li>
              <Link href="/daftar" className="text-[#ffffff]/90 hover:text-[#9fe870] transition-colors">
                Daftar Akun Baru
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#ffffff]/15">
        <div className="mx-auto max-w-[1200px] px-5 md:px-6 py-5 flex flex-col sm:flex-row justify-between gap-2 text-[13px] text-[#ffffff]/70">
          <span>Titip Kopi Nusantara · Seluruh produk dikelola langsung oleh pemilik resmi</span>
          <span>Format Pemesanan Wajib: Nama · Outlet · Detail Pesanan</span>
        </div>
      </div>
    </footer>
  );
}
