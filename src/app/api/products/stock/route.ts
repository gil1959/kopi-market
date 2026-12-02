import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("products");
    const variantId = req.nextUrl.searchParams.get("variantId") || undefined;

    const histories = await prisma.stockHistory.findMany({
      where: variantId ? { variantId } : undefined,
      include: {
        variant: { include: { product: { select: { nama: true } } } },
        admin: { select: { nama: true } },
      },
      orderBy: { waktu: "desc" },
      take: 100,
    });

    return NextResponse.json({ histories });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat riwayat stok";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin("products");
    const body = await req.json();

    // Impor massal CSV harga/stok (format baris: SKU,HARGA,STOK)
    if (body.mode === "bulk_csv" && typeof body.csvText === "string") {
      const lines = body.csvText
        .split(/\r?\n/)
        .map((l: string) => l.trim())
        .filter((l: string) => l.length > 0 && !l.toUpperCase().startsWith("SKU"));

      let updatedCount = 0;
      const errors: string[] = [];

      await prisma.$transaction(async (tx) => {
        for (const line of lines) {
          const [rawSku, rawHarga, rawStok] = line.split(",").map((s: string) => s.trim());
          if (!rawSku) continue;
          const variant = await tx.productVariant.findUnique({
            where: { sku: rawSku.toUpperCase() },
          });
          if (!variant) {
            errors.push(`SKU ${rawSku} tidak ditemukan`);
            continue;
          }

          const newHarga = rawHarga ? Math.max(1000, Number(rawHarga)) : variant.harga;
          const newStok = rawStok !== undefined && rawStok !== "" ? Math.max(0, Number(rawStok)) : variant.stok;
          const diff = newStok - variant.stok;

          await tx.productVariant.update({
            where: { id: variant.id },
            data: { harga: newHarga, stok: newStok },
          });

          if (diff !== 0) {
            await tx.stockHistory.create({
              data: {
                variantId: variant.id,
                jenisPerubahan: diff > 0 ? "MASUK" : "KOREKSI",
                jumlah: Math.abs(diff),
                alasan: "Pembaruan massal stok dan harga melalui impor CSV",
                adminId: admin.id,
              },
            });
          }
          updatedCount += 1;
        }
      });

      return NextResponse.json({
        updatedCount,
        errors,
        message: `${updatedCount} varian berhasil diperbarui dari data impor.`,
      });
    }

    // Penyesuaian stok manual per varian
    const { variantId, jenisPerubahan, jumlah, alasan } = body;
    const qty = Math.max(1, Number(jumlah || 0));

    if (!variantId || !alasan || String(alasan).trim().length < 3) {
      return NextResponse.json(
        { error: "Varian, jumlah, dan alasan penyesuaian stok wajib diisi." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({ where: { id: variantId } });
      if (!variant) throw new Error("Varian produk tidak ditemukan.");

      let nextStok = variant.stok;
      if (jenisPerubahan === "MASUK" || jenisPerubahan === "RETUR") {
        nextStok = variant.stok + qty;
      } else if (jenisPerubahan === "KELUAR") {
        nextStok = Math.max(0, variant.stok - qty);
      } else {
        // KOREKSI: set stok ke nilai baru
        nextStok = Math.max(0, Number(body.stokBaru ?? variant.stok));
      }

      const saved = await tx.productVariant.update({
        where: { id: variant.id },
        data: { stok: nextStok },
      });

      await tx.stockHistory.create({
        data: {
          variantId: variant.id,
          jenisPerubahan: jenisPerubahan || "KOREKSI",
          jumlah: jenisPerubahan === "KOREKSI" ? Math.abs(nextStok - variant.stok) : qty,
          alasan: String(alasan).trim(),
          adminId: admin.id,
        },
      });

      return saved;
    });

    return NextResponse.json({ variant: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui stok";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 500 });
  }
}
