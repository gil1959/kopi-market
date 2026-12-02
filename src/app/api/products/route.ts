import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { computeAvailableStock } from "@/lib/order-state";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const search = (sp.get("search") || "").trim().toLowerCase();
  const category = (sp.get("category") || "").trim();
  const minPrice = Number(sp.get("minPrice") || 0);
  const maxPrice = Number(sp.get("maxPrice") || 0);
  const stockFilter = sp.get("stock") || "all"; // all | tersedia | habis | tipis
  const minRating = Number(sp.get("minRating") || 0);
  const sort = sp.get("sort") || "terbaru"; // terlaris | termurah | termahal | terbaru | rating
  const includeInactive = sp.get("admin") === "1";
  const page = Math.max(1, Number(sp.get("page") || 1));
  const pageSize = Math.min(50, Math.max(1, Number(sp.get("pageSize") || 12)));

  let categoryIds: string[] | undefined;
  if (category && category !== "semua") {
    const cat = await prisma.category.findFirst({
      where: { OR: [{ id: category }, { slug: category }] },
      include: { children: { select: { id: true } } },
    });
    if (cat) {
      categoryIds = [cat.id, ...cat.children.map((c) => c.id)];
    }
  }

  const products = await prisma.product.findMany({
    where: {
      deletedAt: null,
      status: includeInactive ? undefined : "AKTIF",
      categoryId: categoryIds ? { in: categoryIds } : undefined,
    },
    include: {
      category: { include: { parent: true } },
      variants: { orderBy: { harga: "asc" } },
      reviews: {
        where: { status: "TAMPIL" },
        select: { rating: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Hitung total terjual per produk untuk sorting terlaris
  const soldAgg = await prisma.orderItem.groupBy({
    by: ["variantId"],
    _sum: { qty: true },
  });
  const soldByVariant = new Map<string, number>();
  for (const row of soldAgg) {
    soldByVariant.set(row.variantId, row._sum.qty ?? 0);
  }

  let enriched = products.map((p) => {
    const minHarga = p.variants.length > 0 ? Math.min(...p.variants.map((v) => v.harga)) : 0;
    const maxHarga = p.variants.length > 0 ? Math.max(...p.variants.map((v) => v.harga)) : 0;
    const totalAvailable = p.variants.reduce(
      (sum, v) => sum + computeAvailableStock(v.stok, v.reservedStok),
      0
    );
    const hasLowStock = p.variants.some(
      (v) => computeAvailableStock(v.stok, v.reservedStok) <= v.lowStockThreshold
    );
    const reviewCount = p.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Number(
            (p.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1)
          )
        : 0;
    const totalSold = p.variants.reduce((sum, v) => sum + (soldByVariant.get(v.id) ?? 0), 0);

    return {
      ...p,
      minHarga,
      maxHarga,
      totalAvailable,
      hasLowStock,
      avgRating,
      reviewCount,
      totalSold,
    };
  });

  if (search) {
    enriched = enriched.filter(
      (p) =>
        p.nama.toLowerCase().includes(search) ||
        p.sku.toLowerCase().includes(search) ||
        p.category.nama.toLowerCase().includes(search) ||
        p.deskripsi.toLowerCase().includes(search)
    );
  }

  if (minPrice > 0) {
    enriched = enriched.filter((p) => p.maxHarga >= minPrice);
  }
  if (maxPrice > 0) {
    enriched = enriched.filter((p) => p.minHarga <= maxPrice);
  }
  if (stockFilter === "tersedia") {
    enriched = enriched.filter((p) => p.totalAvailable > 0);
  } else if (stockFilter === "habis") {
    enriched = enriched.filter((p) => p.totalAvailable === 0);
  } else if (stockFilter === "tipis") {
    enriched = enriched.filter((p) => p.hasLowStock);
  }

  if (minRating > 0) {
    enriched = enriched.filter((p) => p.avgRating >= minRating);
  }

  switch (sort) {
    case "termurah":
      enriched.sort((a, b) => a.minHarga - b.minHarga);
      break;
    case "termahal":
      enriched.sort((a, b) => b.minHarga - a.minHarga);
      break;
    case "terlaris":
      enriched.sort((a, b) => b.totalSold - a.totalSold);
      break;
    case "rating":
      enriched.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
      break;
    default:
      enriched.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const paginated = enriched.slice(start, start + pageSize);

  return NextResponse.json({
    products: paginated,
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin("products");
    const body = await req.json();

    const nama = String(body.nama || "").trim();
    const sku = String(body.sku || "").trim().toUpperCase();
    const categoryId = String(body.categoryId || "").trim();
    const deskripsi = String(body.deskripsi || "").trim();
    const satuan = String(body.satuan || "gram").trim();
    const gambar = String(body.gambar || "/images/prod-arabika-gayo.jpg").trim();
    const variants = Array.isArray(body.variants) ? body.variants : [];

    if (!nama || !sku || !categoryId || variants.length === 0) {
      return NextResponse.json(
        { error: "Nama produk, SKU, kategori, dan minimal satu varian wajib diisi." },
        { status: 400 }
      );
    }

    const slugBase = nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const slug = `${slugBase}_${Date.now().toString().slice(-4)}`;

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          nama,
          slug,
          sku,
          categoryId,
          deskripsi: deskripsi || "Produk kopi pilihan edisi Titip Kopi.",
          satuan,
          gambar,
          status: body.status === "NONAKTIF" ? "NONAKTIF" : "AKTIF",
          isNew: Boolean(body.isNew),
          isFeatured: Boolean(body.isFeatured),
          createdById: admin.id,
          variants: {
            create: variants.map((v: Record<string, unknown>, idx: number) => ({
              namaVarian: String(v.namaVarian || `Varian ${idx + 1}`).trim(),
              sku: String(v.sku || `${sku}.V${idx + 1}`).trim().toUpperCase(),
              harga: Math.max(1000, Number(v.harga || 0)),
              hargaCoret: v.hargaCoret ? Number(v.hargaCoret) : null,
              stok: Math.max(0, Number(v.stok || 0)),
              lowStockThreshold: Math.max(1, Number(v.lowStockThreshold || 5)),
              tierPricingJson: Array.isArray(v.tierPricing)
                ? JSON.stringify(v.tierPricing)
                : "[]",
            })),
          },
        },
        include: { variants: true, category: true },
      });

      await tx.stockHistory.createMany({
        data: product.variants.map((v) => ({
          variantId: v.id,
          jenisPerubahan: "MASUK",
          jumlah: v.stok,
          alasan: "Stok awal penambahan produk baru",
          adminId: admin.id,
        })),
      });

      return product;
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err: unknown) {
    console.error("Create product error:", err);
    const msg = err instanceof Error ? err.message : "Gagal menambahkan produk";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 500 });
  }
}
