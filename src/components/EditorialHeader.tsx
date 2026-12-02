"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Menu, ShoppingBag, User, X } from "lucide-react";
import { isAdminRole } from "@/lib/constants";

interface MeState {
  user: {
    id: string;
    nama: string;
    email: string;
    role: string;
  } | null;
  cartCount: number;
  unreadNotifications: number;
}

export function EditorialHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [me, setMe] = useState<MeState>({
    user: null,
    cartCount: 0,
    unreadNotifications: 0,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setMe({
            user: data.user || null,
            cartCount: data.cartCount || 0,
            unreadNotifications: data.unreadNotifications || 0,
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMe({ user: null, cartCount: 0, unreadNotifications: 0 });
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  const navLinks = [
    {
      href: "/katalog",
      label: "Menu Kafe",
      active: pathname.startsWith("/katalog") || pathname.startsWith("/produk"),
    },
    {
      href: "/#brand-populer",
      label: "Brand Kafe",
      active: false,
    },
    {
      href: "/#cara-titip",
      label: "Cara Titip",
      active: false,
    },
  ];

  return (
    <>
      <header className="no-print sticky top-0 z-40 w-full bg-[#ffffff] border-b border-[#e8ebe6]">
        <div className="mx-auto max-w-[1200px] px-5 md:px-6 h-[80px] flex items-center justify-between gap-6">
          {/* Left: Clean Brand Wordmark + Plain Flat Text Nav Links (matching Wise screenshot) */}
          <div className="flex items-center gap-10">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-[#163300] font-black text-[23px] tracking-[-0.04em] uppercase"
            >
              {/* Crisp angular geometric mark (zero circular bubbles) */}
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M3 4H21L17.5 10H9.5L8 13H15.5L13 19H3L6.5 13H3.5L7 7H3V4Z"
                  fill="#163300"
                />
              </svg>
              <span>TITIPKOPI</span>
            </Link>

            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-7"
            >
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-[15px] font-semibold transition-colors ${
                    item.active
                      ? "text-[#163300] underline underline-offset-[6px] decoration-2"
                      : "text-[#163300] hover:text-[#054d28]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right Cluster: Clearly Visible Cart Icon, Auth Actions (Log in + Lime Sign up like Wise) */}
          <div className="flex items-center gap-5">
            <Link
              href="/keranjang"
              aria-label="Keranjang Belanja"
              className="inline-flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[#163300] hover:bg-[#e8ebe6] text-[15px] font-semibold transition-colors tabular-nums"
            >
              <ShoppingBag className="w-[22px] h-[22px] shrink-0" strokeWidth={2.1} />
              <span className="hidden sm:inline">Keranjang</span>
              {me.cartCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-[6px] bg-[#163300] text-[#9fe870] text-[12px] font-bold">
                  {me.cartCount}
                </span>
              )}
            </Link>

            {me.user ? (
              <div className="hidden md:flex items-center gap-5">
                <Link
                  href="/pesanan"
                  className={`text-[15px] font-semibold transition-colors ${
                    pathname.startsWith("/pesanan")
                      ? "text-[#163300] underline underline-offset-[6px] decoration-2"
                      : "text-[#163300] hover:text-[#054d28]"
                  }`}
                >
                  Pesanan Saya
                </Link>

                <Link
                  href="/akun"
                  aria-label="Notifikasi"
                  className="relative inline-flex items-center justify-center p-2 rounded-[8px] text-[#163300] hover:bg-[#e8ebe6] transition-colors"
                >
                  <Bell className="w-[21px] h-[21px]" strokeWidth={2.1} />
                  {me.unreadNotifications > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-[5px] bg-[#cb272f] text-[#ffffff] text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                      {me.unreadNotifications}
                    </span>
                  )}
                </Link>

                {isAdminRole(me.user.role) ? (
                  <Link
                    href="/admin"
                    className="wise-btn wise-btn-pill wise-btn-forest py-2.5 px-5 text-[14px]"
                  >
                    Dasbor Admin
                  </Link>
                ) : (
                  <Link
                    href="/akun"
                    className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#163300] hover:text-[#054d28]"
                  >
                    <User className="w-[20px] h-[20px]" strokeWidth={2.1} />
                    <span>{me.user.nama.split(" ")[0]}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-[15px] font-semibold text-[#6a6c6a] hover:text-[#163300] cursor-pointer"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-5">
                <Link
                  href="/masuk"
                  className="text-[15px] font-semibold text-[#163300] hover:text-[#054d28] transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="wise-btn wise-btn-pill wise-btn-lime py-2.5 px-6 text-[15px]"
                >
                  Daftar
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-[8px] text-[#163300] hover:bg-[#e8ebe6] cursor-pointer"
            >
              <Menu className="w-6 h-6" strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </header>

      {/* Clean Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0e0f0c]/45">
          <div
            className="flex-1"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="w-full max-w-[340px] h-full bg-[#ffffff] flex flex-col justify-between overflow-y-auto p-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#e8ebe6]">
                <span className="font-black text-[19px] tracking-[-0.03em] text-[#163300]">
                  TITIPKOPI
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Tutup menu"
                  className="p-2 rounded-[8px] text-[#163300] hover:bg-[#e8ebe6] cursor-pointer"
                >
                  <X className="w-6 h-6" strokeWidth={2.1} />
                </button>
              </div>

              <nav className="flex flex-col gap-1">
                {[
                  { href: "/", label: "Beranda" },
                  { href: "/katalog", label: "Menu Kopi Kafe" },
                  { href: "/keranjang", label: "Keranjang Belanja" },
                  { href: "/pesanan", label: "Pesanan Saya" },
                  { href: "/akun", label: "Profil dan Notifikasi" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`px-3.5 py-3 rounded-[8px] text-[16px] font-semibold transition-colors ${
                      pathname === item.href
                        ? "bg-[#e2f6d5] text-[#163300]"
                        : "text-[#163300] hover:bg-[#e8ebe6]"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="pt-4 border-t border-[#e8ebe6] space-y-3">
                {me.user ? (
                  <>
                    <div className="text-[15px] font-bold text-[#0e0f0c]">
                      {me.user.nama}
                    </div>
                    <div className="text-[13px] text-[#6a6c6a]">{me.user.email}</div>
                    <div className="flex flex-col gap-2 pt-2">
                      {isAdminRole(me.user.role) && (
                        <Link
                          href="/admin"
                          onClick={() => setMobileOpen(false)}
                          className="wise-btn wise-btn-forest w-full"
                        >
                          Buka Dasbor Admin
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="wise-btn wise-btn-outline w-full"
                      >
                        Keluar Akun
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    <Link
                      href="/daftar"
                      onClick={() => setMobileOpen(false)}
                      className="wise-btn wise-btn-pill wise-btn-lime w-full"
                    >
                      Daftar Akun
                    </Link>
                    <Link
                      href="/masuk"
                      onClick={() => setMobileOpen(false)}
                      className="wise-btn wise-btn-outline w-full"
                    >
                      Masuk
                    </Link>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-6 border-t border-[#e8ebe6] text-[13px] text-[#6a6c6a]">
              Titip Kopi · Layanan Jasa Titip Kopi Kafe
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
