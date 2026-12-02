import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { computeAvailableStock } from "@/lib/order-state";
import { ORDER_STATUS_META, OrderStatusKey } from "@/lib/constants";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("dashboard");

    const sp = req.nextUrl.searchParams;
    const range = sp.get("range") || "bulanan"; // harian | mingguan | bulanan | semua | custom
    const dateFrom = sp.get("dateFrom");
    const dateTo = sp.get("dateTo");

    const now = new Date();
    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (range === "harian") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (range === "mingguan") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === "bulanan") {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (range === "custom" && dateFrom) {
      startDate = new Date(dateFrom);
      if (dateTo) {
        endDate = new Date(dateTo);
        endDate.setHours(23, 59, 59, 999);
      }
    }

    const whereDate =
      startDate || endDate
        ? {
            createdAt: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate ? { lte: endDate } : {}),
            },
          }
        : {};

    const [orders, variants, newCustomersCount, failedPayments, recentComplaints] =
      await Promise.all([
        prisma.order.findMany({
          where: whereDate,
          include: {
            items: {
              include: {
                variant: {
                  include: {
                    product: { include: { category: true } },
                  },
                },
              },
            },
            payments: true,
          },
          orderBy: { createdAt: "asc" },
        }),
        prisma.productVariant.findMany({
          where: { product: { deletedAt: null } },
          include: { product: true },
        }),
        prisma.user.count({
          where: {
            role: "CUSTOMER",
            ...whereDate,
          },
        }),
        prisma.payment.findMany({
          where: { status: "FAILED" },
          include: { order: { select: { orderNumber: true, namaPemesan: true } } },
          orderBy: { waktu: "desc" },
          take: 5,
        }),
        prisma.order.findMany({
          where: { status: "RETUR_KOMPLAIN" },
          select: { orderNumber: true, namaPemesan: true, outletTujuan: true, updatedAt: true },
          orderBy: { updatedAt: "desc" },
          take: 5,
        }),
      ]);

    const revenueStatuses = new Set([
      "PEMBAYARAN_DIKONFIRMASI",
      "DIPROSES",
      "DIKEMAS",
      "DITITIPKAN_KE_OUTLET",
      "DITERIMA_SELESAI",
    ]);

    let totalSales = 0;
    const statusMap = new Map<string, number>();
    const categoryRevenueMap = new Map<string, number>();
    const productSalesMap = new Map<string, { nama: string; qty: number; revenue: number }>();
    const dailyTrendMap = new Map<string, number>();

    for (const o of orders) {
      statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
      if (revenueStatuses.has(o.status)) {
        totalSales += o.total;
        const dayKey = o.createdAt.toISOString().slice(0, 10).replace(/-/g, "/");
        dailyTrendMap.set(dayKey, (dailyTrendMap.get(dayKey) || 0) + o.total);

        for (const item of o.items) {
          const catName = item.variant.product.category.nama;
          categoryRevenueMap.set(
            catName,
            (categoryRevenueMap.get(catName) || 0) + item.subtotal
          );

          const prev = productSalesMap.get(item.productName) || {
            nama: item.productName,
            qty: 0,
            revenue: 0,
          };
          prev.qty += item.qty;
          prev.revenue += item.subtotal;
          productSalesMap.set(item.productName, prev);
        }
      }
    }

    const lowStockVariants = variants
      .map((v) => ({
        id: v.id,
        productName: v.product.nama,
        variantName: v.namaVarian,
        sku: v.sku,
        available: computeAvailableStock(v.stok, v.reservedStok),
        threshold: v.lowStockThreshold,
      }))
      .filter((v) => v.available <= v.threshold)
      .sort((a, b) => a.available - b.available);

    const statusBreakdown = Array.from(statusMap.entries()).map(([status, count]) => ({
      status,
      label: ORDER_STATUS_META[status as OrderStatusKey]?.label || status,
      count,
    }));

    const categoryRevenue = Array.from(categoryRevenueMap.entries())
      .map(([category, revenue]) => ({ category, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    const salesTrend = Array.from(dailyTrendMap.entries()).map(([date, revenue]) => ({
      date,
      revenue,
    }));

    const newOrdersPending = orders
      .filter((o) => o.status === "MENUNGGU_PEMBAYARAN" || o.status === "PEMBAYARAN_DIKONFIRMASI")
      .slice(-5)
      .reverse()
      .map((o) => ({
        orderNumber: o.orderNumber,
        namaPemesan: o.namaPemesan,
        outletTujuan: o.outletTujuan,
        status: o.status,
        total: o.total,
      }));

    return NextResponse.json({
      summary: {
        totalSales,
        totalOrders: orders.length,
        paidOrders: orders.filter((o) => revenueStatuses.has(o.status)).length,
        newCustomersCount,
        lowStockCount: lowStockVariants.length,
        complaintsCount: recentComplaints.length,
      },
      statusBreakdown,
      categoryRevenue,
      topProducts,
      salesTrend,
      lowStockVariants,
      alerts: {
        newOrdersPending,
        failedPayments,
        recentComplaints,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat dashboard.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 500 });
  }
}
