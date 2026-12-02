import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeAvailableStock } from "@/lib/order-state";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { id } = await context.params;
  const item = await prisma.cartItem.findUnique({
    where: { id },
    include: { cart: true, variant: true },
  });

  if (!item || item.cart.userId !== user.id) {
    return NextResponse.json({ error: "Item keranjang tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json();
  const nextQty = body.qty !== undefined ? Math.max(1, Number(body.qty)) : item.qty;
  const available = computeAvailableStock(item.variant.stok, item.variant.reservedStok);

  if (nextQty > available) {
    return NextResponse.json(
      { error: `Stok tersedia saat ini hanya ${available} unit.` },
      { status: 400 }
    );
  }

  const updated = await prisma.cartItem.update({
    where: { id },
    data: {
      qty: nextQty,
      namaPemesan:
        body.namaPemesan !== undefined ? String(body.namaPemesan).trim() || null : item.namaPemesan,
      outletTujuan:
        body.outletTujuan !== undefined ? String(body.outletTujuan).trim() || null : item.outletTujuan,
      catatanPesanan:
        body.catatanPesanan !== undefined
          ? String(body.catatanPesanan).trim() || null
          : item.catatanPesanan,
    },
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { id } = await context.params;
  const item = await prisma.cartItem.findUnique({
    where: { id },
    include: { cart: true },
  });

  if (!item || item.cart.userId !== user.id) {
    return NextResponse.json({ error: "Item keranjang tidak ditemukan." }, { status: 404 });
  }

  await prisma.cartItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
