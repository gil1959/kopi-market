import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { cartAddSchema } from "@/lib/validators";
import { computeAvailableStock, getTieredUnitPrice } from "@/lib/order-state";
import { calculateServiceFee, getSystemConfig } from "@/lib/settings";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ items: [], subtotal: 0, biayaLayanan: 0, total: 0 });
  }

  const [cart, config] = await Promise.all([
    prisma.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: { include: { category: true } },
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    getSystemConfig(),
  ]);

  const items = (cart?.items || []).map((item) => {
    const availableStok = computeAvailableStock(
      item.variant.stok,
      item.variant.reservedStok
    );
    const unitPrice = getTieredUnitPrice(
      item.variant.harga,
      item.qty,
      item.variant.tierPricingJson
    );
    return {
      ...item,
      availableStok,
      hargaSatuan: unitPrice,
      subtotal: unitPrice * item.qty,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);
  const biayaLayanan = items.length > 0 ? calculateServiceFee(subtotal, config) : 0;

  return NextResponse.json({
    items,
    subtotal,
    biayaLayanan,
    total: subtotal + biayaLayanan,
    config: {
      biayaLayananMode: config.biayaLayananMode,
      biayaLayananValue: config.biayaLayananValue,
    },
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan masuk ke akun pelanggan terlebih dahulu untuk menambahkan ke keranjang." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = cartAddSchema.safeParse({
      ...body,
      qty: Number(body.qty || 1),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data keranjang tidak valid" },
        { status: 400 }
      );
    }

    const { variantId, qty, namaPemesan, outletTujuan, catatanPesanan } = parsed.data;

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true },
    });

    if (!variant || variant.product.status !== "AKTIF" || variant.product.deletedAt) {
      return NextResponse.json(
        { error: "Produk atau varian tidak tersedia." },
        { status: 404 }
      );
    }

    const available = computeAvailableStock(variant.stok, variant.reservedStok);
    if (available < qty) {
      return NextResponse.json(
        { error: `Stok tersedia saat ini hanya ${available} unit.` },
        { status: 400 }
      );
    }

    const cart = await prisma.cart.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });

    const existing = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        variantId,
        outletTujuan: outletTujuan || null,
        namaPemesan: namaPemesan || null,
      },
    });

    if (existing) {
      const nextQty = existing.qty + qty;
      if (nextQty > available) {
        return NextResponse.json(
          { error: `Jumlah di keranjang melebihi stok tersedia (${available} unit).` },
          { status: 400 }
        );
      }
      const updated = await prisma.cartItem.update({
        where: { id: existing.id },
        data: {
          qty: nextQty,
          catatanPesanan: catatanPesanan || existing.catatanPesanan,
        },
      });
      return NextResponse.json({ item: updated });
    }

    const created = await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        variantId,
        qty,
        namaPemesan: namaPemesan || null,
        outletTujuan: outletTujuan || null,
        catatanPesanan: catatanPesanan || null,
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error("Add cart error:", err);
    return NextResponse.json({ error: "Gagal menambahkan ke keranjang." }, { status: 500 });
  }
}
