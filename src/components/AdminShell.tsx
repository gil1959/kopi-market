"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AdminPermission,
  hasAdminPermission,
  isAdminRole,
  ROLE_LABELS,
} from "@/lib/constants";

interface AdminUser {
  id: string;
  nama: string;
  email: string;
  role: string;
}

const NAV_ITEMS: Array<{
  href: string;
  label: string;
  permission: AdminPermission;
}> = [
  { href: "/admin", label: "Dashboard", permission: "dashboard" },
  { href: "/admin/produk", label: "Produk dan Stok", permission: "products" },
  { href: "/admin/pesanan", label: "Pesanan dan Outlet", permission: "orders" },
  { href: "/admin/voucher", label: "Voucher Diskon", permission: "vouchers" },
  { href: "/admin/ulasan", label: "Ulasan Produk", permission: "reviews" },
  { href: "/admin/pengguna", label: "Pengguna dan Admin", permission: "users" },
  { href: "/admin/laporan", label: "Laporan Bisnis", permission: "reports" },
  { href: "/admin/pengaturan", label: "Pengaturan Sistem", permission: "settings" },
];

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!data.user || !isAdminRole(data.user.role)) {
          router.replace("/admin/masuk");
          return;
        }
        setAdmin(data.user);
        setChecking(false);
      })
      .catch(() => {
        router.replace("/admin/masuk");
      });
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/masuk");
    router.refresh();
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[#ffffff] text-[#454745] flex items-center justify-center p-10">
        <div className="wise-card px-8 py-6 font-medium text-[#0e0f0c]">
          Memverifikasi sesi pengelola...
        </div>
      </div>
    );
  }

  if (!admin) return null;

  const visibleNav = NAV_ITEMS.filter((item) =>
    hasAdminPermission(admin.role, item.permission)
  );

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <header className="no-print sticky top-0 z-40 bg-[#163300] text-[#ffffff]">
        <div className="mx-auto max-w-[1280px] px-5 md:px-6 h-[64px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="flex items-center gap-2 font-black text-[19px] tracking-[-0.03em] uppercase text-[#ffffff]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M3 4H21L17.5 10H9.5L8 13H15.5L13 19H3L6.5 13H3.5L7 7H3V4Z"
                  fill="#9fe870"
                />
              </svg>
              <span>TITIPKOPI ADMIN</span>
            </Link>
            <span className="hidden sm:inline-block px-2.5 py-1 text-[11px] font-bold bg-[#9fe870] text-[#163300] rounded-[6px]">
              {ROLE_LABELS[admin.role] || admin.role}
            </span>
          </div>

          <div className="flex items-center gap-4 text-[14px]">
            <span className="hidden md:inline text-[#ffffff]/80 font-medium">
              {admin.nama}
            </span>
            <Link
              href="/"
              className="text-[#9fe870] font-semibold hover:underline underline-offset-[3px]"
            >
              Lihat Toko
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-1.5 rounded-[8px] border border-[#ffffff]/40 text-[#ffffff] hover:bg-[#054d28] text-[13px] font-semibold cursor-pointer transition-colors"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1280px] px-5 md:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <aside className="no-print lg:col-span-3 xl:col-span-2 wise-card p-3 space-y-1">
          <div className="px-3 py-2 text-[12px] font-bold uppercase tracking-[0.04em] text-[#6a6c6a]">
            Modul Pengelola
          </div>
          <nav className="flex flex-row lg:flex-col flex-wrap gap-1">
            {visibleNav.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2.5 text-[14px] font-semibold rounded-[8px] transition-colors ${
                    active
                      ? "bg-[#9fe870] text-[#163300]"
                      : "text-[#163300] hover:bg-[#e2f6d5]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="lg:col-span-9 xl:col-span-10 space-y-6 min-w-0">
          <div className="border-b border-[#e8ebe6] pb-4">
            <h1 className="wise-display text-[30px] md:text-[42px] text-[#0e0f0c]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-[15px] text-[#6a6c6a]">{subtitle}</p>
            )}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
