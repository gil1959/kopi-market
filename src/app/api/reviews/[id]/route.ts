import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("reviews");
    const { id } = await context.params;
    const body = await req.json();

    const updated = await prisma.review.update({
      where: { id },
      data: {
        balasanAdmin:
          body.balasanAdmin !== undefined ? String(body.balasanAdmin).trim() : undefined,
        status:
          body.status === "TAMPIL" || body.status === "SEMBUNYI"
            ? body.status
            : undefined,
      },
    });

    return NextResponse.json({ review: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui ulasan.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 400 });
  }
}
