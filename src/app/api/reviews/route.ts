import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { reviewSchema } from "@/lib/validators";
import { ORDER_STATUS } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const adminMode = req.nextUrl.searchParams.get("admin") === "1";
  const productId = req.nextUrl.searchParams.get("productId") || undefined;

  if (adminMode) {
    try {
      await requireAdmin("reviews");
    } catch {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }
  }

  const reviews = await prisma.review.findMany({
    where: {
      productId,
      status: adminMode ? undefined : "TAMPIL",
    },
    include: {
      user: { select: { nama: true, email: true } },
      product: { select: { id: true, nama: true, slug: true } },
      order: { select: { orderNumber: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse({
      ...body,
      rating: Number(body.rating),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data ulasan tidak valid." },
        { status: 400 }
      );
    }

    const { productId, orderId, rating, komentar } = parsed.data;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { variant: true } } },
    });

    if (!order || order.userId !== user.id) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    if (order.status !== ORDER_STATUS.DITERIMA_SELESAI) {
      return NextResponse.json(
        { error: "Ulasan hanya dapat diberikan setelah pesanan berstatus Diterima dan Selesai." },
        { status: 400 }
      );
    }

    const hasProduct = order.items.some((i) => i.variant.productId === productId);
    if (!hasProduct) {
      return NextResponse.json(
        { error: "Produk tersebut tidak termasuk dalam pesanan ini." },
        { status: 400 }
      );
    }

    const review = await prisma.review.upsert({
      where: {
        productId_userId_orderId: {
          productId,
          userId: user.id,
          orderId,
        },
      },
      update: { rating, komentar },
      create: {
        productId,
        userId: user.id,
        orderId,
        rating,
        komentar,
        status: "TAMPIL",
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error("Create review error:", err);
    return NextResponse.json({ error: "Gagal menyimpan ulasan." }, { status: 500 });
  }
}
