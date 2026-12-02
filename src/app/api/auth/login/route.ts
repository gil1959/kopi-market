import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Akses demo satu klik untuk pelanggan
    if (body?.demoEmail && typeof body.demoEmail === "string") {
      const demoUser = await prisma.user.findUnique({
        where: { email: body.demoEmail.toLowerCase() },
      });
      if (!demoUser || demoUser.role !== "CUSTOMER" || demoUser.status !== "AKTIF") {
        return NextResponse.json(
          { error: "Akun pelanggan demo tidak tersedia." },
          { status: 404 }
        );
      }
      await createSessionCookie({
        userId: demoUser.id,
        email: demoUser.email,
        role: demoUser.role,
        nama: demoUser.nama,
      });
      return NextResponse.json({
        user: {
          id: demoUser.id,
          nama: demoUser.nama,
          email: demoUser.email,
          role: demoUser.role,
        },
      });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Email dan kata sandi wajib diisi" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Email atau kata sandi tidak sesuai." },
        { status: 401 }
      );
    }

    if (user.status !== "AKTIF") {
      return NextResponse.json(
        { error: "Akun Anda sedang dinonaktifkan oleh pengelola." },
        { status: 403 }
      );
    }

    await createSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
      nama: user.nama,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Gagal memproses permintaan masuk." },
      { status: 500 }
    );
  }
}
