import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("vouchers");
    const { id } = await context.params;
    const body = await req.json();

    const updated = await prisma.voucher.update({
      where: { id },
      data: {
        jenisDiskon: body.jenisDiskon === "NOMINAL" ? "NOMINAL" : body.jenisDiskon === "PERSENTASE" ? "PERSENTASE" : undefined,
        nilai: body.nilai !== undefined ? Math.max(1, Number(body.nilai)) : undefined,
        minPembelian: body.minPembelian !== undefined ? Math.max(0, Number(body.minPembelian)) : undefined,
        kuota: body.kuota !== undefined ? Math.max(1, Number(body.kuota)) : undefined,
        status: body.status === "AKTIF" || body.status === "NONAKTIF" ? body.status : undefined,
      },
    });

    return NextResponse.json({ voucher: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui voucher.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("vouchers");
    const { id } = await context.params;
    await prisma.voucher.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus voucher.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 400 });
  }
}
