import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("products");
    const { id } = await context.params;
    const body = await req.json();

    const updated = await prisma.category.update({
      where: { id },
      data: {
        nama: typeof body.nama === "string" ? body.nama.trim() : undefined,
        parentId: body.parentId === "" ? null : body.parentId,
        status: body.status === "NONAKTIF" ? "NONAKTIF" : body.status === "AKTIF" ? "AKTIF" : undefined,
      },
    });

    return NextResponse.json({ category: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui kategori";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("products");
    const { id } = await context.params;

    const count = await prisma.product.count({ where: { categoryId: id, deletedAt: null } });
    if (count > 0) {
      return NextResponse.json(
        { error: "Kategori masih memiliki produk aktif. Nonaktifkan atau pindahkan produk terlebih dahulu." },
        { status: 400 }
      );
    }

    await prisma.category.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus kategori";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 500 });
  }
}
