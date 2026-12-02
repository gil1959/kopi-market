import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { computeAvailableStock } from "@/lib/order-state";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await prisma.product.findFirst({
    where: {
      deletedAt: null,
      OR: [{ slug }, { id: slug }],
    },
    include: {
      category: true,
      variants: { orderBy: { harga: "asc" } },
      reviews: {
        where: { status: "TAMPIL" },
        include: { user: { select: { nama: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product) {
    notFound();
  }

  const relatedRaw = await prisma.product.findMany({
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
            product.reviews.reduce((s, r) => s + r.rating, 0) /
            product.reviews.length
          ).toFixed(1)
        )
      : 0;

  const serializedProduct = {
    ...product,
    avgRating,
    reviewCount: product.reviews.length,
    variants: product.variants.map((v) => ({
      ...v,
      availableStok: computeAvailableStock(v.stok, v.reservedStok),
    })),
    reviews: product.reviews.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };

  const related = relatedRaw.map((p) => {
    const minHarga = p.variants.length > 0 ? Math.min(...p.variants.map((v) => v.harga)) : 0;
    const maxHarga = p.variants.length > 0 ? Math.max(...p.variants.map((v) => v.harga)) : 0;
    const totalAvailable = p.variants.reduce(
      (s, v) => s + computeAvailableStock(v.stok, v.reservedStok),
      0
    );
    const hasLowStock = p.variants.some(
      (v) => computeAvailableStock(v.stok, v.reservedStok) <= v.lowStockThreshold
    );
    const reviewCount = p.reviews.length;
    const rAvg =
      reviewCount > 0
        ? Number((p.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount).toFixed(1))
        : 0;
    return {
      ...p,
      minHarga,
      maxHarga,
      totalAvailable,
      hasLowStock,
      avgRating: rAvg,
      reviewCount,
    };
  });

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <main className="mx-auto max-w-[1200px] px-5 md:px-6 pt-8">
        <ProductDetailClient product={serializedProduct} related={related} />
      </main>
      <EditorialFooter />
    </div>
  );
}
