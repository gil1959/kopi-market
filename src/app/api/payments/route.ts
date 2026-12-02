import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import {
  confirmOrderPayment,
  expirePendingOrderIfNeeded,
  notifyAdmins,
  notifyCustomer,
  signWebhookPayload,
} from "@/lib/order-state";
import { generateGatewayRef } from "@/lib/format";
import { getSystemConfig } from "@/lib/settings";
import { ORDER_STATUS } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, orderNumber, metode } = body;

    if (!orderNumber) {
      return NextResponse.json({ error: "Nomor pesanan wajib disertakan." }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { payments: { orderBy: { waktu: "desc" } }, items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    // 1. Konfirmasi Manual oleh Admin (fallback transfer manual)
    if (action === "manual_confirm") {
      const admin = await requireAdmin("orders");
      const ref = generateGatewayRef("MANUAL");
      const updated = await confirmOrderPayment({
        orderId: order.id,
        metode: "TRANSFER_MANUAL",
        gatewayRefId: ref,
        actorType: "ADMIN",
        actorName: admin.nama,
        keterangan:
          String(body.catatan || "").trim() ||
          `Pembayaran transfer manual dikonfirmasi oleh ${admin.nama}.`,
      });
      return NextResponse.json({ order: updated });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    // 2. Buat transaksi pembayaran dummy di gateway
    if (action === "create" || action === "retry") {
      const config = await getSystemConfig();
      const selectedMethod = String(metode || "QRIS");

      if (!config.activePaymentMethods.includes(selectedMethod)) {
        return NextResponse.json(
          { error: "Metode pembayaran tersebut sedang dinonaktifkan oleh pengelola." },
          { status: 400 }
        );
      }

      if (order.status === ORDER_STATUS.KEDALUWARSA && action === "retry") {
        // Izinkan retry jika belum dibatalkan admin (PRD 6.6)
        const nextExpiry = new Date(
          Date.now() + config.paymentExpiryHours * 60 * 60 * 1000
        );
        await prisma.$transaction(async (tx) => {
          for (const item of order.items) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { reservedStok: { increment: item.qty } },
            });
          }
          await tx.order.update({
            where: { id: order.id },
            data: {
              status: ORDER_STATUS.MENUNGGU_PEMBAYARAN,
              paymentExpiresAt: nextExpiry,
            },
          });
          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: ORDER_STATUS.MENUNGGU_PEMBAYARAN,
              keterangan: "Pelanggan menginisiasi pembayaran ulang dan stok kembali direservasi.",
              actorType: "CUSTOMER",
              actorName: user.nama,
            },
          });
        });
      }

      const refId = generateGatewayRef(selectedMethod);
      const payment = await prisma.payment.create({
        data: {
          orderId: order.id,
          metode: selectedMethod,
          gatewayRefId: refId,
          jumlah: order.total,
          status: "PENDING",
          catatan:
            selectedMethod === "TRANSFER_MANUAL"
              ? "Menunggu konfirmasi transfer manual oleh admin"
              : `Tagihan gateway demo dibuat untuk kanal ${selectedMethod}`,
        },
      });

      const signedDemoPayload = JSON.stringify({
        orderNumber: order.orderNumber,
        gatewayRefId: refId,
        metode: selectedMethod,
        status: "PAID",
      });
      const demoSignature = signWebhookPayload(signedDemoPayload);

      return NextResponse.json({
        payment,
        webhookPreview: {
          endpoint: "/api/payments/webhook",
          signature: demoSignature,
        },
      });
    }

    // 3. Simulasi Gateway Demo: Bayar Berhasil
    if (action === "simulate_paid") {
      const latestPayment = order.payments[0];
      const selectedMethod = String(metode || latestPayment?.metode || "QRIS");
      const refId = latestPayment?.gatewayRefId || generateGatewayRef(selectedMethod);

      const updated = await confirmOrderPayment({
        orderId: order.id,
        paymentId: latestPayment?.id,
        metode: selectedMethod,
        gatewayRefId: refId,
        actorType: "SYSTEM",
        actorName: "Gateway Pembayaran Demo",
        keterangan: `Simulasi callback pembayaran berhasil melalui kanal ${selectedMethod} (${refId}).`,
      });

      return NextResponse.json({
        order: updated,
        message: "Pembayaran berhasil dikonfirmasi secara otomatis.",
      });
    }

    // 4. Simulasi Gateway Demo: Pembayaran Gagal
    if (action === "simulate_failed") {
      const latestPayment = order.payments[0];
      if (latestPayment) {
        await prisma.payment.update({
          where: { id: latestPayment.id },
          data: {
            status: "FAILED",
            catatan: "Simulasi pembayaran gagal dari kanal gateway demo",
          },
        });
      } else {
        await prisma.payment.create({
          data: {
            orderId: order.id,
            metode: String(metode || "QRIS"),
            gatewayRefId: generateGatewayRef(String(metode || "QRIS")),
            jumlah: order.total,
            status: "FAILED",
            catatan: "Simulasi pembayaran gagal dari kanal gateway demo",
          },
        });
      }

      await notifyCustomer({
        userId: order.userId,
        tipe: "PAYMENT_FAILED",
        judul: "Pembayaran Gagal",
        isi: `Transaksi untuk pesanan ${order.orderNumber} gagal diproses. Anda dapat mencoba bayar ulang atau memilih metode lain.`,
        orderNumber: order.orderNumber,
      });

      await notifyAdmins({
        tipe: "PAYMENT_FAILED",
        judul: "Pembayaran Gagal Terdeteksi",
        isi: `Pembayaran pesanan ${order.orderNumber} gagal pada kanal ${metode || "QRIS"}.`,
        orderNumber: order.orderNumber,
      });

      return NextResponse.json({
        ok: true,
        message: "Simulasi pembayaran gagal tercatat. Anda dapat mencoba pembayaran ulang.",
      });
    }

    // 5. Simulasi Gateway Demo: Kedaluwarsa (lepas stok reservasi!)
    if (action === "simulate_expired") {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentExpiresAt: new Date(Date.now() - 1000) },
      });
      await expirePendingOrderIfNeeded(order.id);
      return NextResponse.json({
        ok: true,
        message: "Pesanan ditandai kedaluwarsa dan stok reservasi telah dilepas kembali.",
      });
    }

    return NextResponse.json({ error: "Aksi pembayaran tidak dikenal." }, { status: 400 });
  } catch (err: unknown) {
    console.error("Payment error:", err);
    const msg = err instanceof Error ? err.message : "Gagal memproses pembayaran.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
