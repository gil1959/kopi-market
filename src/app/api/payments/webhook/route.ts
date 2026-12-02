import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  confirmOrderPayment,
  expirePendingOrderIfNeeded,
  verifyWebhookSignature,
} from "@/lib/order-state";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-titipkopi-signature") || "";

    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Tanda tangan webhook tidak valid." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as {
      orderNumber: string;
      gatewayRefId: string;
      metode: string;
      status: "PAID" | "FAILED" | "EXPIRED";
    };

    const order = await prisma.order.findUnique({
      where: { orderNumber: payload.orderNumber },
    });

    if (!order) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    if (payload.status === "PAID") {
      await confirmOrderPayment({
        orderId: order.id,
        metode: payload.metode || "QRIS",
        gatewayRefId: payload.gatewayRefId,
        actorType: "SYSTEM",
        actorName: "Webhook Payment Gateway",
        keterangan: `Callback webhook terverifikasi untuk transaksi ${payload.gatewayRefId}.`,
      });
    } else if (payload.status === "FAILED") {
      await prisma.payment.updateMany({
        where: { gatewayRefId: payload.gatewayRefId },
        data: { status: "FAILED", catatan: "Callback gagal dari gateway pembayaran" },
      });
    } else if (payload.status === "EXPIRED") {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentExpiresAt: new Date(Date.now() - 1000) },
      });
      await expirePendingOrderIfNeeded(order.id);
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: "Gagal memproses callback webhook." }, { status: 400 });
  }
}
