import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#ffffff] text-[#454745] flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-[680px] wise-dark-card p-8 md:p-12 space-y-6 text-center">
        <div className="wise-display text-[88px] md:text-[120px] text-[#9fe870]">
          404
        </div>
        <h1 className="wise-heading text-[28px] md:text-[36px] text-[#ffffff]">
          Halaman Tidak Ditemukan
        </h1>
        <p className="prose-wise mx-auto text-[16px] text-[#ffffff]/85">
          Tautan yang Anda buka mungkin sudah dipindahkan atau tidak tersedia pada katalog Titip Kopi saat ini.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
          <Link href="/" className="wise-btn wise-btn-lime">
            Kembali ke Halaman Utama
          </Link>
          <Link
            href="/katalog"
            className="text-[#9fe870] font-semibold underline underline-offset-[3px] hover:opacity-85"
          >
            Jelajahi Katalog Kopi
          </Link>
        </div>
      </div>
    </main>
  );
}
