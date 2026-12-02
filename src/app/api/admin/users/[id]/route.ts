import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const current = await requireAdmin("users");
    const { id } = await context.params;
    const body = await req.json();

    if (id === current.id && body.status === "BLOKIR") {
      return NextResponse.json(
        { error: "Anda tidak dapat menonaktifkan akun sendiri." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        status:
          body.status === "AKTIF" || body.status === "BLOKIR" ? body.status : undefined,
        role:
          current.role === "SUPER_ADMIN" && typeof body.role === "string"
            ? body.role
            : undefined,
        twoFactorEnabled:
          typeof body.twoFactorEnabled === "boolean"
            ? body.twoFactorEnabled
            : undefined,
      },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        status: true,
        twoFactorEnabled: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui pengguna.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 400 });
  }
}
