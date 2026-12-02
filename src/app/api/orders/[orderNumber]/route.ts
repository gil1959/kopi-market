import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  hasAdminPermission,
  isAdminRole,
  ORDER_STATUS,
  OrderStatusKey,
} from "@/lib/constants";
import {
  expirePendingOrderIfNeeded,
  transitionOrderStatus,
} from "@/lib/order-state";
import { formatPemesananSchema } from "@/lib/validators";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { orderNumber } = await context.params;
  const raw = await prisma.order.findUnique({ where: { orderNumber }, select: { id: true } });
  if (raw) {
    await expirePendingOrderIfNeeded(raw.id);
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      user: { select: { id: true, nama: true, email: true, noHp: true } },
      items: {
        include: {
          variant: {
            include: {
              product: { select: { id: true, slug: true, gambar: true } },
            },
          },
        },
      },
      payments: { orderBy: { waktu: "desc" } },
      statusHistory: { orderBy: { waktu: "asc" } },
      formatLogs: { orderBy: { waktu: "desc" } },
      reviews: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  const isAdmin = isAdminRole(user.role);
  if (!isAdmin && order.userId !== user.id) {
    return NextResponse.json({ error: "Anda tidak memiliki akses ke pesanan ini." }, { status: 403 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { orderNumber } = await context.params;
  const order = await prisma.order.findUnique({
    where: { orderNumber },
  });

  if (!order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  const isAdmin = isAdminRole(user.role) && hasAdminPermission(user.role, "orders");
  if (!isAdmin && order.userId !== user.id) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();

    // Aksi 1: Admin memperbarui Format Pemesanan + simpan audit OrderFormatLog (PRD 6.8)
    if (body.action === "update_format") {
      if (!isAdmin) {
        return NextResponse.json({ error: "Hanya admin yang dapat mengubah format pemesanan." }, { status: 403 });
      }
      const parsed = formatPemesananSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Format pemesanan tidak lengkap" },
          { status: 400 }
        );
      }

      const oldFormat = {
        namaPemesan: order.namaPemesan,
        outletTujuan: order.outletTujuan,
        catatanPesanan: order.catatanPesanan,
      };
      const newFormat = parsed.data;
      const alasan =
        String(body.alasan || "").trim() || "Perbaikan data format pemesanan oleh admin";

      const updated = await prisma.$transaction(async (tx) => {
        const saved = await tx.order.update({
          where: { id: order.id },
          data: {
            namaPemesan: newFormat.namaPemesan,
            outletTujuan: newFormat.outletTujuan,
            catatanPesanan: newFormat.catatanPesanan,
          },
        });
        await tx.orderFormatLog.create({
          data: {
            orderId: order.id,
            oldFormatJson: JSON.stringify(oldFormat),
            newFormatJson: JSON.stringify(newFormat),
            adminName: user.nama,
            alasan,
          },
        });
        return saved;
      });

      return NextResponse.json({ order: updated });
    }

    // Aksi 2: Admin memperbarui catatan internal
    if (body.action === "update_note") {
      if (!isAdmin) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      const updated = await prisma.order.update({
        where: { id: order.id },
        data: { catatanAdmin: String(body.catatanAdmin || "").trim() },
      });
      return NextResponse.json({ order: updated });
    }

    // Aksi 3: Pelanggan konfirmasi diterima, membatalkan sebelum diproses, atau ajukan retur
    if (!isAdmin) {
      const customerAction = body.action;
      if (customerAction === "customer_cancel") {
        if (
          order.status !== ORDER_STATUS.MENUNGGU_PEMBAYARAN &&
          order.status !== ORDER_STATUS.PEMBAYARAN_DIKONFIRMASI
        ) {
          return NextResponse.json(
            { error: "Pesanan yang sudah diproses tidak dapat dibatalkan langsung oleh pelanggan." },
            { status: 400 }
          );
        }
        const reason =
          String(body.alasan || "").trim() || "Dibatalkan oleh pelanggan sebelum diproses.";
        await transitionOrderStatus({
          orderId: order.id,
          targetStatus: ORDER_STATUS.DIBATALKAN,
          keterangan: reason,
          cancelReason: reason,
          actorType: "CUSTOMER",
          actorName: user.nama,
        });
        return NextResponse.json({ ok: true });
      }

      if (customerAction === "customer_complete") {
        if (order.status !== ORDER_STATUS.DITITIPKAN_KE_OUTLET) {
          return NextResponse.json(
            { error: "Konfirmasi penerimaan hanya tersedia saat pesanan sudah dititipkan ke outlet." },
            { status: 400 }
          );
        }
        await transitionOrderStatus({
          orderId: order.id,
          targetStatus: ORDER_STATUS.DITERIMA_SELESAI,
          keterangan: "Pelanggan mengonfirmasi pesanan telah diterima di outlet dengan baik.",
          actorType: "CUSTOMER",
          actorName: user.nama,
        });
        return NextResponse.json({ ok: true });
      }

      if (customerAction === "customer_return") {
        if (order.status !== ORDER_STATUS.DITERIMA_SELESAI) {
          return NextResponse.json(
            { error: "Pengajuan retur hanya dapat dilakukan setelah pesanan berstatus Diterima dan Selesai." },
            { status: 400 }
          );
        }
        const reason = String(body.alasan || "").trim();
        if (reason.length < 5) {
          return NextResponse.json(
            { error: "Tuliskan alasan komplain atau retur minimal 5 karakter." },
            { status: 400 }
          );
        }
        await transitionOrderStatus({
          orderId: order.id,
          targetStatus: ORDER_STATUS.RETUR_KOMPLAIN,
          keterangan: reason,
          actorType: "CUSTOMER",
          actorName: user.nama,
        });
        return NextResponse.json({ ok: true });
      }

      return NextResponse.json({ error: "Aksi pelanggan tidak valid." }, { status: 400 });
    }

    // Aksi 4: Admin ubah status pesanan sesuai 11 alur PRD 6.7.1
    const targetStatus = body.status as OrderStatusKey;
    if (!targetStatus || !(targetStatus in ORDER_STATUS)) {
      return NextResponse.json({ error: "Status tujuan tidak valid." }, { status: 400 });
    }

    const keterangan =
      String(body.keterangan || "").trim() ||
      `Status diperbarui oleh ${user.nama}.`;

    if (targetStatus === ORDER_STATUS.DIBATALKAN && !body.keterangan) {
      return NextResponse.json(
        { error: "Alasan pembatalan wajib dicatat." },
        { status: 400 }
      );
    }

    const res = await transitionOrderStatus({
      orderId: order.id,
      targetStatus,
      keterangan,
      cancelReason: targetStatus === ORDER_STATUS.DIBATALKAN ? keterangan : undefined,
      actorType: "ADMIN",
      actorName: user.nama,
    });

    return NextResponse.json({ ok: true, status: res.finalStatus });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui pesanan.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
