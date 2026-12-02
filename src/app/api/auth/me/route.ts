import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, cartCount: 0, unreadNotifications: 0 });
  }

  const [cart, unreadNotifications] = await Promise.all([
    prisma.cart.findUnique({
      where: { userId: user.id },
      include: { items: { select: { qty: true } } },
    }),
    prisma.notification.count({
      where: { userId: user.id, kanal: "IN_APP", statusBaca: false },
    }),
  ]);

  const cartCount = cart?.items.reduce((sum, item) => sum + item.qty, 0) ?? 0;

  return NextResponse.json({
    user,
    cartCount,
    unreadNotifications,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const nama = typeof body.nama === "string" && body.nama.trim().length >= 2 ? body.nama.trim() : user.nama;
    const noHp = typeof body.noHp === "string" && body.noHp.trim().length >= 8 ? body.noHp.trim() : user.noHp;
    const alamatJson = Array.isArray(body.addresses)
      ? JSON.stringify(body.addresses)
      : user.alamatJson;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { nama, noHp, alamatJson },
      select: {
        id: true,
        nama: true,
        email: true,
        noHp: true,
        role: true,
        status: true,
        alamatJson: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json({ error: "Gagal memperbarui profil." }, { status: 500 });
  }
}
