import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const includeAll = req.nextUrl.searchParams.get("all") === "1";

  const categories = await prisma.category.findMany({
    where: includeAll ? undefined : { status: "AKTIF" },
    include: {
      parent: { select: { id: true, nama: true } },
      children: { select: { id: true, nama: true, slug: true, status: true } },
      _count: { select: { products: true } },
    },
    orderBy: [{ parentId: "asc" }, { nama: "asc" }],
  });

  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin("products");
    const body = await req.json();
    const nama = String(body.nama || "").trim();
    if (nama.length < 2) {
      return NextResponse.json({ error: "Nama kategori wajib diisi." }, { status: 400 });
    }

    const slug =
      String(body.slug || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "") ||
      nama
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");

    const created = await prisma.category.create({
      data: {
        nama,
        slug: `${slug}_${Date.now().toString().slice(-4)}`,
        parentId: body.parentId || null,
        status: body.status === "NONAKTIF" ? "NONAKTIF" : "AKTIF",
      },
    });

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal membuat kategori";
    const status = msg.startsWith("FORBIDDEN") ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
