import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("reports");

    const sp = req.nextUrl.searchParams;
    const type = sp.get("type") || "penjualan"; // penjualan | stok | pembayaran | pelanggan
    const dateFrom = sp.get("dateFrom");
    const dateTo = sp.get("dateTo");
    const exportCsv = sp.get("export") === "csv";

    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (dateFrom) dateFilter.gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }
    const hasDate = Boolean(dateFilter.gte || dateFilter.lte);

    if (type === "stok") {
      const histories = await prisma.stockHistory.findMany({
        where: hasDate ? { waktu: dateFilter } : undefined,
        include: {
          variant: { include: { product: { select: { nama: true } } } },
          admin: { select: { nama: true } },
        },
        orderBy: { waktu: "desc" },
      });

      if (exportCsv) {
        const header = "Waktu,Produk,Varian,SKU,Jenis Perubahan,Jumlah,Alasan,Pelaksana";
        const rows = histories.map((h) =>
          [
            h.waktu.toISOString(),
            `"${h.variant.product.nama}"`,
            `"${h.variant.namaVarian}"`,
            h.variant.sku,
            h.jenisPerubahan,
            h.jumlah,
            `"${h.alasan.replace(/"/g, '""')}"`,
            `"${h.admin?.nama || "Sistem"}"`,
          ].join(",")
        );
        return new NextResponse([header, ...rows].join("\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="laporan_mutasi_stok.csv"',
          },
        });
      }

      return NextResponse.json({ type, rows: histories });
    }

    if (type === "pembayaran") {
      const payments = await prisma.payment.findMany({
        where: hasDate ? { waktu: dateFilter } : undefined,
        include: {
          order: { select: { orderNumber: true, namaPemesan: true, status: true } },
        },
        orderBy: { waktu: "desc" },
      });

      const summary = {
        suksesCount: payments.filter((p) => p.status === "PAID").length,
        suksesTotal: payments
          .filter((p) => p.status === "PAID")
          .reduce((s, p) => s + p.jumlah, 0),
        gagalCount: payments.filter((p) => p.status === "FAILED" || p.status === "EXPIRED").length,
        refundCount: payments.filter(
          (p) => p.status === "REFUND_PROCESSING" || p.status === "REFUNDED"
        ).length,
        refundTotal: payments
          .filter((p) => p.status === "REFUND_PROCESSING" || p.status === "REFUNDED")
          .reduce((s, p) => s + p.jumlah, 0),
      };

      if (exportCsv) {
        const header = "Waktu,Referensi Gateway,Nomor Pesanan,Pemesan,Metode,Jumlah,Status";
        const rows = payments.map((p) =>
          [
            p.waktu.toISOString(),
            p.gatewayRefId,
            p.order.orderNumber,
            `"${p.order.namaPemesan}"`,
            p.metode,
            p.jumlah,
            p.status,
          ].join(",")
        );
        return new NextResponse([header, ...rows].join("\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="laporan_rekonsiliasi_pembayaran.csv"',
          },
        });
      }

      return NextResponse.json({ type, summary, rows: payments });
    }

    if (type === "pelanggan") {
      const customers = await prisma.user.findMany({
        where: { role: "CUSTOMER" },
        include: {
          orders: {
            where: hasDate ? { createdAt: dateFilter } : undefined,
          },
        },
      });

      const rows = customers
        .map((c) => {
          const validOrders = c.orders.filter(
            (o) => !["DIBATALKAN", "KEDALUWARSA", "REFUND_SELESAI"].includes(o.status)
          );
          return {
            id: c.id,
            nama: c.nama,
            email: c.email,
            noHp: c.noHp,
            totalOrders: c.orders.length,
            completedOrActiveOrders: validOrders.length,
            totalSpend: validOrders.reduce((s, o) => s + o.total, 0),
          };
        })
        .sort((a, b) => b.totalSpend - a.totalSpend);

      if (exportCsv) {
        const header = "Nama Pelanggan,Email,No HP,Total Pesanan,Total Belanja";
        const csvRows = rows.map((r) =>
          [`"${r.nama}"`, r.email, r.noHp, r.totalOrders, r.totalSpend].join(",")
        );
        return new NextResponse([header, ...csvRows].join("\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="laporan_pelanggan_loyal.csv"',
          },
        });
      }

      return NextResponse.json({ type, rows });
    }

    // Default: laporan penjualan
    const orders = await prisma.order.findMany({
      where: hasDate ? { createdAt: dateFilter } : undefined,
      include: {
        items: {
          include: {
            variant: { include: { product: { include: { category: true } } } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const summary = {
      totalTransaksi: orders.length,
      omzetKotor: orders.reduce((s, o) => s + o.subtotal, 0),
      biayaLayanan: orders.reduce((s, o) => s + o.biayaLayanan, 0),
      totalDiskon: orders.reduce((s, o) => s + o.diskon, 0),
      pendapatanBersih: orders
        .filter((o) =>
          [
            "PEMBAYARAN_DIKONFIRMASI",
            "DIPROSES",
            "DIKEMAS",
            "DITITIPKAN_KE_OUTLET",
            "DITERIMA_SELESAI",
          ].includes(o.status)
        )
        .reduce((s, o) => s + o.total, 0),
    };

    if (exportCsv) {
      const header = "Tanggal,Nomor Pesanan,Pemesan,Outlet,Status,Subtotal,Biaya Layanan,Diskon,Total";
      const rows = orders.map((o) =>
        [
          o.createdAt.toISOString(),
          o.orderNumber,
          `"${o.namaPemesan}"`,
          `"${o.outletTujuan}"`,
          o.status,
          o.subtotal,
          o.biayaLayanan,
          o.diskon,
          o.total,
        ].join(",")
      );
      return new NextResponse([header, ...rows].join("\n"), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="laporan_penjualan.csv"',
        },
      });
    }

    return NextResponse.json({ type: "penjualan", summary, rows: orders });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat laporan.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 500 });
  }
}
