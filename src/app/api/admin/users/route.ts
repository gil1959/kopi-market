import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/constants";

export async function GET() {
  try {
    await requireAdmin("users");

    const users = await prisma.user.findMany({
      include: {
        orders: {
          select: { id: true, orderNumber: true, total: true, status: true, createdAt: true },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const sanitized = users.map((u) => ({
      id: u.id,
      nama: u.nama,
      email: u.email,
      noHp: u.noHp,
      role: u.role,
      status: u.status,
      twoFactorEnabled: u.twoFactorEnabled,
      createdAt: u.createdAt,
      orderCount: u.orders.length,
      totalSpend: u.orders.reduce((s, o) => s + o.total, 0),
      recentOrders: u.orders.slice(0, 3),
    }));

    return NextResponse.json({ users: sanitized });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat pengguna.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const current = await requireAdmin("users");
    if (current.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat menambah akun admin baru." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const nama = String(body.nama || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const noHp = String(body.noHp || "081200000000").trim();
    const password = String(body.password || "").trim();
    const role = String(body.role || "ADMIN_PESANAN");

    if (!nama || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Nama, email, dan kata sandi minimal 6 karakter wajib diisi." },
        { status: 400 }
      );
    }

    if (!ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number])) {
      return NextResponse.json({ error: "Peran admin tidak valid." }, { status: 400 });
    }

    const created = await prisma.user.create({
      data: {
        nama,
        email,
        noHp,
        passwordHash: hashPassword(password),
        role,
        status: "AKTIF",
        twoFactorEnabled: Boolean(body.twoFactorEnabled),
      },
      select: {
        id: true,
        nama: true,
        email: true,
        noHp: true,
        role: true,
        status: true,
        twoFactorEnabled: true,
      },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menambah akun admin.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
