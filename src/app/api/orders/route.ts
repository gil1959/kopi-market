import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminPermission, isAdminRole } from "@/lib/constants";
import { expirePendingOrderIfNeeded } from "@/lib/order-state";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const scope = sp.get("scope") || "customer";
  const status = sp.get("status") || "semua";
  const search = (sp.get("search") || "").trim().toLowerCase();
  const metode = sp.get("metode") || "semua";
  const dateFrom = sp.get("dateFrom");
  const dateTo = sp.get("dateTo");
  const exportCsv = sp.get("export") === "csv";

  const isAdminQuery = scope === "admin";
  if (isAdminQuery && (!isAdminRole(user.role) || !hasAdminPermission(user.role, "orders"))) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const createdFilter: { gte?: Date; lte?: Date } = {};
  if (dateFrom) createdFilter.gte = new Date(dateFrom);
  if (dateTo) {
    const end = new Date(dateTo);
    end.setHours(23, 59, 59, 999);
    createdFilter.lte = end;
  }

  // Periksa otomatis pesanan pending yang melewati batas bayar
  const pendingOrders = await prisma.order.findMany({
    where: {
      status: "MENUNGGU_PEMBAYARAN",
      paymentExpiresAt: { lt: new Date() },
    },
    select: { id: true },
  });
  for (const po of pendingOrders) {
    await expirePendingOrderIfNeeded(po.id);
  }

  const orders = await prisma.order.findMany({
    where: {
      userId: isAdminQuery ? undefined : user.id,
      status: status && status !== "semua" ? status : undefined,
      createdAt:
        createdFilter.gte || createdFilter.lte ? createdFilter : undefined,
    },
    include: {
      user: { select: { id: true, nama: true, email: true, noHp: true } },
      items: true,
      payments: { orderBy: { waktu: "desc" } },
      statusHistory: { orderBy: { waktu: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  let filtered = orders;
  if (search) {
    filtered = filtered.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(search) ||
        o.namaPemesan.toLowerCase().includes(search) ||
        o.outletTujuan.toLowerCase().includes(search) ||
        o.user.nama.toLowerCase().includes(search) ||
        o.user.email.toLowerCase().includes(search)
    );
  }

  if (metode && metode !== "semua") {
    filtered = filtered.filter((o) =>
      o.payments.some((p) => p.metode === metode)
    );
  }

  if (exportCsv && isAdminQuery) {
    const header = [
      "Nomor Pesanan",
      "Tanggal",
      "Nama Pemesan",
      "Outlet Tujuan",
      "Detail Pesanan",
      "Status",
      "Metode Pembayaran",
      "Subtotal",
      "Biaya Layanan",
      "Diskon",
      "Total",
    ].join(",");

    const rows = filtered.map((o) =>
      [
        o.orderNumber,
        o.createdAt.toISOString(),
        `"${o.namaPemesan.replace(/"/g, '""')}"`,
        `"${o.outletTujuan.replace(/"/g, '""')}"`,
        `"${o.catatanPesanan.replace(/"/g, '""')}"`,
        o.status,
        o.payments[0]?.metode || "BELUM_DIPILIH",
        o.subtotal,
        o.biayaLayanan,
        o.diskon,
        o.total,
      ].join(",")
    );

    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="laporan_pesanan_titip_kopi.csv"',
      },
    });
  }

  return NextResponse.json({ orders: filtered });
}
