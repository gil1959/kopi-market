import crypto from "crypto";
import { prisma } from "./prisma";
import {
  ALLOWED_ADMIN_TRANSITIONS,
  ORDER_STATUS,
  ORDER_STATUS_META,
  OrderStatusKey,
} from "./constants";
import { getSystemConfig } from "./settings";

export interface TierPrice {
  minQty: number;
  harga: number;
}

export function parseTierPricing(json: string): TierPrice[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t) => typeof t?.minQty === "number" && typeof t?.harga === "number")
      .sort((a, b) => b.minQty - a.minQty);
  } catch {
    return [];
  }
}

export function getTieredUnitPrice(baseHarga: number, qty: number, tierPricingJson: string): number {
  const tiers = parseTierPricing(tierPricingJson);
  for (const tier of tiers) {
    if (qty >= tier.minQty) {
      return tier.harga;
    }
  }
  return baseHarga;
}

export function computeAvailableStock(stok: number, reservedStok: number): number {
  return Math.max(0, stok - reservedStok);
}

export function signWebhookPayload(payloadString: string): string {
  const secret =
    process.env.PAYMENT_WEBHOOK_SECRET || "titip_kopi_webhook_hmac_demo_secret_2026";
  return crypto.createHmac("sha256", secret).update(payloadString).digest("hex");
}

export function verifyWebhookSignature(payloadString: string, signature: string): boolean {
  const expected = signWebhookPayload(payloadString);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature || "", "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function notifyAdmins(params: {
  tipe: string;
  judul: string;
  isi: string;
  orderNumber?: string;
}) {
  const admins = await prisma.user.findMany({
    where: {
      role: { in: ["SUPER_ADMIN", "ADMIN_PRODUK", "ADMIN_PESANAN"] },
      status: "AKTIF",
    },
    select: { id: true },
  });

  if (admins.length === 0) return;

  await prisma.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      tipe: params.tipe,
      judul: params.judul,
      isi: params.isi,
      kanal: "IN_APP",
      orderNumber: params.orderNumber,
    })),
  });
}

export async function notifyCustomer(params: {
  userId: string;
  tipe: string;
  judul: string;
  isi: string;
  orderNumber?: string;
}) {
  await prisma.notification.createMany({
    data: [
      {
        userId: params.userId,
        tipe: params.tipe,
        judul: params.judul,
        isi: params.isi,
        kanal: "IN_APP",
        orderNumber: params.orderNumber,
      },
      {
        userId: params.userId,
        tipe: params.tipe,
        judul: params.judul,
        isi: params.isi,
        kanal: "EMAIL_LOG",
        orderNumber: params.orderNumber,
      },
    ],
  });
}

export async function expirePendingOrderIfNeeded(orderId: string): Promise<boolean> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) return false;
  if (order.status !== ORDER_STATUS.MENUNGGU_PEMBAYARAN) return false;
  if (new Date(order.paymentExpiresAt).getTime() > Date.now()) return false;

  await prisma.$transaction(async (tx) => {
    const fresh = await tx.order.findUnique({
      where: { id: order.id },
      include: { items: true },
    });
    if (!fresh || fresh.status !== ORDER_STATUS.MENUNGGU_PEMBAYARAN) return;

    for (const item of fresh.items) {
      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
      });
      if (!variant) continue;
      const newReserved = Math.max(0, variant.reservedStok - item.qty);
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { reservedStok: newReserved },
      });
      await tx.stockHistory.create({
        data: {
          variantId: item.variantId,
          jenisPerubahan: "PELEPASAN",
          jumlah: item.qty,
          alasan: `Pelepasan reservasi otomatis karena pesanan ${fresh.orderNumber} kedaluwarsa`,
        },
      });
    }

    await tx.order.update({
      where: { id: fresh.id },
      data: { status: ORDER_STATUS.KEDALUWARSA },
    });

    await tx.payment.updateMany({
      where: { orderId: fresh.id, status: "PENDING" },
      data: { status: "EXPIRED" },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: fresh.id,
        status: ORDER_STATUS.KEDALUWARSA,
        keterangan: "Batas waktu pembayaran berakhir. Stok reservasi dilepas kembali.",
        actorType: "SYSTEM",
        actorName: "Sistem Otomatis",
      },
    });
  });

  await notifyCustomer({
    userId: order.userId,
    tipe: "ORDER_EXPIRED",
    judul: "Pesanan Kedaluwarsa",
    isi: `Pesanan ${order.orderNumber} melewati batas waktu pembayaran sehingga dibatalkan otomatis.`,
    orderNumber: order.orderNumber,
  });

  return true;
}

export async function confirmOrderPayment(params: {
  orderId: string;
  paymentId?: string;
  metode: string;
  gatewayRefId: string;
  actorType: "ADMIN" | "SYSTEM";
  actorName: string;
  keterangan?: string;
}) {
  const config = await getSystemConfig();

  const updatedOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: params.orderId },
      include: { items: true },
    });
    if (!order) {
      throw new Error("Pesanan tidak ditemukan");
    }

    if (
      order.status === ORDER_STATUS.PEMBAYARAN_DIKONFIRMASI ||
      order.status === ORDER_STATUS.DIPROSES ||
      order.status === ORDER_STATUS.DIKEMAS ||
      order.status === ORDER_STATUS.DITITIPKAN_KE_OUTLET ||
      order.status === ORDER_STATUS.DITERIMA_SELESAI
    ) {
      return order;
    }

    if (
      order.status !== ORDER_STATUS.MENUNGGU_PEMBAYARAN &&
      order.status !== ORDER_STATUS.KEDALUWARSA
    ) {
      throw new Error("Status pesanan tidak dapat dikonfirmasi pembayarannya");
    }

    const wasReserved = order.status === ORDER_STATUS.MENUNGGU_PEMBAYARAN;

    for (const item of order.items) {
      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
      });
      if (!variant) continue;

      if (variant.stok < item.qty) {
        throw new Error(`Stok varian ${item.variantName} tidak mencukupi untuk konfirmasi`);
      }

      const newStok = Math.max(0, variant.stok - item.qty);
      const newReserved = wasReserved
        ? Math.max(0, variant.reservedStok - item.qty)
        : variant.reservedStok;

      await tx.productVariant.update({
        where: { id: item.variantId },
        data: {
          stok: newStok,
          reservedStok: newReserved,
        },
      });

      await tx.stockHistory.create({
        data: {
          variantId: item.variantId,
          jenisPerubahan: "KELUAR",
          jumlah: item.qty,
          alasan: `Penjualan terkonfirmasi untuk pesanan ${order.orderNumber}`,
        },
      });
    }

    if (params.paymentId) {
      await tx.payment.update({
        where: { id: params.paymentId },
        data: { status: "PAID", catatan: params.keterangan || "Pembayaran berhasil dikonfirmasi" },
      });
    } else {
      await tx.payment.upsert({
        where: { gatewayRefId: params.gatewayRefId },
        update: { status: "PAID", catatan: params.keterangan || "Pembayaran berhasil dikonfirmasi" },
        create: {
          orderId: order.id,
          metode: params.metode,
          gatewayRefId: params.gatewayRefId,
          jumlah: order.total,
          status: "PAID",
          catatan: params.keterangan || "Pembayaran berhasil dikonfirmasi",
        },
      });
    }

    const saved = await tx.order.update({
      where: { id: order.id },
      data: { status: ORDER_STATUS.PEMBAYARAN_DIKONFIRMASI },
      include: { items: true },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: ORDER_STATUS.PEMBAYARAN_DIKONFIRMASI,
        keterangan:
          params.keterangan ||
          `Pembayaran melalui ${params.metode} telah dikonfirmasi dengan referensi ${params.gatewayRefId}.`,
        actorType: params.actorType,
        actorName: params.actorName,
      },
    });

    return saved;
  });

  const msg = config.notificationTemplates.pembayaranSukses.replace(
    "{orderNumber}",
    updatedOrder.orderNumber
  );

  await notifyCustomer({
    userId: updatedOrder.userId,
    tipe: "PAYMENT_PAID",
    judul: "Pembayaran Dikonfirmasi",
    isi: msg,
    orderNumber: updatedOrder.orderNumber,
  });

  await notifyAdmins({
    tipe: "PAYMENT_RECEIVED",
    judul: "Pembayaran Diterima",
    isi: `Pesanan ${updatedOrder.orderNumber} atas nama ${updatedOrder.namaPemesan} telah lunas dan siap diproses.`,
    orderNumber: updatedOrder.orderNumber,
  });

  for (const item of updatedOrder.items) {
    const v = await prisma.productVariant.findUnique({
      where: { id: item.variantId },
      include: { product: true },
    });
    if (v && computeAvailableStock(v.stok, v.reservedStok) <= v.lowStockThreshold) {
      await notifyAdmins({
        tipe: "LOW_STOCK",
        judul: "Stok Menipis",
        isi: `Stok ${v.product.nama} (${v.namaVarian}) tersisa ${computeAvailableStock(v.stok, v.reservedStok)} unit.`,
      });
    }
  }

  return updatedOrder;
}

export async function transitionOrderStatus(params: {
  orderId: string;
  targetStatus: OrderStatusKey;
  keterangan: string;
  actorType: "ADMIN" | "CUSTOMER" | "SYSTEM";
  actorName: string;
  cancelReason?: string;
}) {
  const config = await getSystemConfig();

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: params.orderId },
      include: { items: true, payments: true },
    });
    if (!order) {
      throw new Error("Pesanan tidak ditemukan");
    }

    const currentStatus = order.status as OrderStatusKey;

    if (params.actorType === "ADMIN") {
      const allowed = ALLOWED_ADMIN_TRANSITIONS[currentStatus] ?? [];
      if (!allowed.includes(params.targetStatus)) {
        throw new Error(
          `Perubahan status dari ${ORDER_STATUS_META[currentStatus].label} ke ${ORDER_STATUS_META[params.targetStatus].label} tidak diizinkan`
        );
      }
    }

    const wasPaid =
      order.payments.some((p) => p.status === "PAID") ||
      [
        "PEMBAYARAN_DIKONFIRMASI",
        "DIPROSES",
        "DIKEMAS",
        "DITITIPKAN_KE_OUTLET",
        "DITERIMA_SELESAI",
        "RETUR_KOMPLAIN",
      ].includes(currentStatus);

    if (params.targetStatus === ORDER_STATUS.DIBATALKAN) {
      if (currentStatus === ORDER_STATUS.MENUNGGU_PEMBAYARAN) {
        for (const item of order.items) {
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
          });
          if (!variant) continue;
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { reservedStok: Math.max(0, variant.reservedStok - item.qty) },
          });
          await tx.stockHistory.create({
            data: {
              variantId: item.variantId,
              jenisPerubahan: "PELEPASAN",
              jumlah: item.qty,
              alasan: `Pelepasan stok karena pesanan ${order.orderNumber} dibatalkan`,
            },
          });
        }
      } else if (wasPaid) {
        for (const item of order.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stok: { increment: item.qty } },
          });
          await tx.stockHistory.create({
            data: {
              variantId: item.variantId,
              jenisPerubahan: "RETUR",
              jumlah: item.qty,
              alasan: `Pengembalian stok karena pesanan lunas ${order.orderNumber} dibatalkan`,
            },
          });
        }
      }
    }

    let finalStatus: OrderStatusKey = params.targetStatus;

    if (params.targetStatus === ORDER_STATUS.DIBATALKAN && wasPaid) {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: ORDER_STATUS.REFUND_DIPROSES,
          cancelReason: params.cancelReason || params.keterangan,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: ORDER_STATUS.DIBATALKAN,
          keterangan: params.cancelReason || params.keterangan,
          actorType: params.actorType,
          actorName: params.actorName,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: ORDER_STATUS.REFUND_DIPROSES,
          keterangan:
            "Alur pengembalian dana dipicu otomatis karena pesanan yang dibatalkan sudah dibayar.",
          actorType: "SYSTEM",
          actorName: "Sistem Otomatis",
        },
      });

      await tx.payment.updateMany({
        where: { orderId: order.id, status: "PAID" },
        data: { status: "REFUND_PROCESSING" },
      });

      finalStatus = ORDER_STATUS.REFUND_DIPROSES;
    } else {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: params.targetStatus,
          cancelReason:
            params.targetStatus === ORDER_STATUS.DIBATALKAN
              ? params.cancelReason || params.keterangan
              : order.cancelReason,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: params.targetStatus,
          keterangan: params.keterangan,
          actorType: params.actorType,
          actorName: params.actorName,
        },
      });

      if (params.targetStatus === ORDER_STATUS.REFUND_DIPROSES) {
        await tx.payment.updateMany({
          where: { orderId: order.id, status: "PAID" },
          data: { status: "REFUND_PROCESSING" },
        });
      }

      if (params.targetStatus === ORDER_STATUS.REFUND_SELESAI) {
        await tx.payment.updateMany({
          where: { orderId: order.id, status: { in: ["PAID", "REFUND_PROCESSING"] } },
          data: { status: "REFUNDED" },
        });
      }
    }

    return {
      order,
      finalStatus,
    };
  });

  const meta = ORDER_STATUS_META[updated.finalStatus];
  let notifIsi = `Status pesanan ${updated.order.orderNumber} diperbarui menjadi ${meta.label}. ${params.keterangan}`;

  if (updated.finalStatus === ORDER_STATUS.DITITIPKAN_KE_OUTLET) {
    notifIsi = config.notificationTemplates.dititipkanOutlet
      .replace("{orderNumber}", updated.order.orderNumber)
      .replace("{namaPemesan}", updated.order.namaPemesan)
      .replace("{outletTujuan}", updated.order.outletTujuan);
  } else if (updated.finalStatus === ORDER_STATUS.DITERIMA_SELESAI) {
    notifIsi = config.notificationTemplates.pesananSelesai.replace(
      "{orderNumber}",
      updated.order.orderNumber
    );
  }

  await notifyCustomer({
    userId: updated.order.userId,
    tipe: `ORDER_${updated.finalStatus}`,
    judul: `Status Pesanan: ${meta.label}`,
    isi: notifIsi,
    orderNumber: updated.order.orderNumber,
  });

  if (updated.finalStatus === ORDER_STATUS.RETUR_KOMPLAIN) {
    await notifyAdmins({
      tipe: "NEW_COMPLAINT",
      judul: "Komplain atau Retur Baru",
      isi: `Pelanggan mengajukan retur untuk pesanan ${updated.order.orderNumber}. Alasan: ${params.keterangan}`,
      orderNumber: updated.order.orderNumber,
    });
  }

  return updated;
}
