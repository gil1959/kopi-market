import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const adminMode = req.nextUrl.searchParams.get("admin") === "1";

  const vouchers = await prisma.voucher.findMany({
    where: adminMode
      ? undefined
      : {
          status: "AKTIF",
          berlakuSampai: { gte: new Date() },
        },
    include: {
      category: { select: { id: true, nama: true } },
      product: { select: { id: true, nama: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ vouchers });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Validasi voucher oleh pelanggan di halaman keranjang/checkout
    if (body.mode === "validate") {
      const kode = String(body.kode || "").trim().toUpperCase();
      const subtotal = Number(body.subtotal || 0);
      if (!kode) {
        return NextResponse.json({ error: "Masukkan kode voucher." }, { status: 400 });
      }
      const voucher = await prisma.voucher.findUnique({ where: { kode } });
      const now = new Date();
      if (!voucher || voucher.status !== "AKTIF") {
        return NextResponse.json({ error: "Kode voucher tidak valid atau tidak aktif." }, { status: 404 });
      }
      if (now < voucher.berlakuDari || now > voucher.berlakuSampai) {
        return NextResponse.json({ error: "Voucher berada di luar masa berlaku." }, { status: 400 });
      }
      if (voucher.terpakai >= voucher.kuota) {
        return NextResponse.json({ error: "Kuota voucher sudah habis." }, { status: 400 });
      }
      if (subtotal < voucher.minPembelian) {
        return NextResponse.json(
          { error: `Minimal transaksi Rp ${voucher.minPembelian.toLocaleString("id-ID")} untuk memakai voucher ini.` },
          { status: 400 }
        );
      }

      const estimasiDiskon =
        voucher.jenisDiskon === "PERSENTASE"
          ? Math.round((subtotal * voucher.nilai) / 100)
          : Math.min(subtotal, voucher.nilai);

      return NextResponse.json({
        valid: true,
        voucher,
        estimasiDiskon,
      });
    }

    // Buat voucher baru oleh Admin
    await requireAdmin("vouchers");
    const kode = String(body.kode || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (kode.length < 3) {
      return NextResponse.json(
        { error: "Kode voucher minimal 3 huruf atau angka tanpa tanda hubung." },
        { status: 400 }
      );
    }

    const created = await prisma.voucher.create({
      data: {
        kode,
        jenisDiskon: body.jenisDiskon === "NOMINAL" ? "NOMINAL" : "PERSENTASE",
        nilai: Math.max(1, Number(body.nilai || 0)),
        minPembelian: Math.max(0, Number(body.minPembelian || 0)),
        kuota: Math.max(1, Number(body.kuota || 50)),
        berlakuDari: body.berlakuDari ? new Date(body.berlakuDari) : new Date(),
        berlakuSampai: body.berlakuSampai
          ? new Date(body.berlakuSampai)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        categoryId: body.categoryId || null,
        productId: body.productId || null,
        status: body.status === "NONAKTIF" ? "NONAKTIF" : "AKTIF",
      },
    });

    return NextResponse.json({ voucher: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memproses voucher.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 400 });
  }
}
