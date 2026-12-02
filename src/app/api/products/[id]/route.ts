import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { computeAvailableStock } from "@/lib/order-state";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const product = await prisma.product.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id }, { slug: id }],
    },
    include: {
      category: { include: { parent: true } },
      variants: {
        orderBy: { harga: "asc" },
      },
      reviews: {
        where: { status: "TAMPIL" },
        include: { user: { select: { nama: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }

  const related = await prisma.product.findMany({
    where: {
      deletedAt: null,
      status: "AKTIF",
      categoryId: product.categoryId,
      id: { not: product.id },
    },
    include: {
      category: true,
      variants: { orderBy: { harga: "asc" } },
      reviews: { where: { status: "TAMPIL" }, select: { rating: true } },
    },
    take: 3,
  });

  const avgRating =
    product.reviews.length > 0
      ? Number(
          (
            product.reviews.reduce((sum, r) => sum + r.rating, 0) /
            product.reviews.length
          ).toFixed(1)
        )
      : 0;

  return NextResponse.json({
    product: {
      ...product,
      avgRating,
      reviewCount: product.reviews.length,
      variants: product.variants.map((v) => ({
        ...v,
        availableStok: computeAvailableStock(v.stok, v.reservedStok),
      })),
    },
    related,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin("products");
    const { id } = await context.params;
    const body = await req.json();

    const updated = await prisma.$transaction(async (tx) => {
      const product = await tx.product.update({
        where: { id },
        data: {
          nama: typeof body.nama === "string" ? body.nama.trim() : undefined,
          sku: typeof body.sku === "string" ? body.sku.trim().toUpperCase() : undefined,
          categoryId: typeof body.categoryId === "string" ? body.categoryId : undefined,
          deskripsi: typeof body.deskripsi === "string" ? body.deskripsi.trim() : undefined,
          satuan: typeof body.satuan === "string" ? body.satuan.trim() : undefined,
          gambar: typeof body.gambar === "string" ? body.gambar.trim() : undefined,
          status:
            body.status === "AKTIF" || body.status === "NONAKTIF"
              ? body.status
              : undefined,
          isNew: typeof body.isNew === "boolean" ? body.isNew : undefined,
          isFeatured: typeof body.isFeatured === "boolean" ? body.isFeatured : undefined,
        },
      });

      if (Array.isArray(body.variants)) {
        for (const v of body.variants) {
          if (v.id) {
            const existing = await tx.productVariant.findUnique({ where: { id: v.id } });
            const newStok = Math.max(0, Number(v.stok ?? existing?.stok ?? 0));
            const diff = existing ? newStok - existing.stok : 0;

            await tx.productVariant.update({
              where: { id: v.id },
              data: {
                namaVarian: String(v.namaVarian || existing?.namaVarian || "").trim(),
                sku: String(v.sku || existing?.sku || "").trim().toUpperCase(),
                harga: Math.max(1000, Number(v.harga ?? existing?.harga ?? 1000)),
                hargaCoret: v.hargaCoret ? Number(v.hargaCoret) : null,
                stok: newStok,
                lowStockThreshold: Math.max(1, Number(v.lowStockThreshold ?? 5)),
              },
            });

            if (diff !== 0) {
              await tx.stockHistory.create({
                data: {
                  variantId: v.id,
                  jenisPerubahan: diff > 0 ? "MASUK" : "KOREKSI",
                  jumlah: Math.abs(diff),
                  alasan: "Penyesuaian stok melalui pembaruan produk admin",
                  adminId: admin.id,
                },
              });
            }
          } else if (v.namaVarian && v.sku) {
            const createdVariant = await tx.productVariant.create({
              data: {
                productId: id,
                namaVarian: String(v.namaVarian).trim(),
                sku: String(v.sku).trim().toUpperCase(),
                harga: Math.max(1000, Number(v.harga || 1000)),
                hargaCoret: v.hargaCoret ? Number(v.hargaCoret) : null,
                stok: Math.max(0, Number(v.stok || 0)),
                lowStockThreshold: Math.max(1, Number(v.lowStockThreshold || 5)),
              },
            });
            await tx.stockHistory.create({
              data: {
                variantId: createdVariant.id,
                jenisPerubahan: "MASUK",
                jumlah: createdVariant.stok,
                alasan: "Penambahan varian baru oleh admin",
                adminId: admin.id,
              },
            });
          }
        }
      }

      return tx.product.findUnique({
        where: { id: product.id },
        include: { variants: true, category: true },
      });
    });

    return NextResponse.json({ product: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui produk";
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

    // Soft delete sesuai PRD 6.2: produk tidak hilang permanen agar riwayat pesanan tetap valid
    await prisma.product.update({
      where: { id },
      data: {
        status: "NONAKTIF",
        deletedAt: new Date(),
      },
    });

    return NextResponse.json({
      ok: true,
      message: "Produk diarsipkan dengan aman (soft delete) agar riwayat transaksi tetap utuh.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus produk";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 500 });
  }
}
