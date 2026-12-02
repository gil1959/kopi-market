import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, verifyPassword } from "@/lib/auth";
import { isAdminRole } from "@/lib/constants";
import { loginSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Akses demo admin satu klik (Super Admin, Admin Produk, Admin Pesanan)
    if (body?.demoAdminEmail && typeof body.demoAdminEmail === "string") {
      const admin = await prisma.user.findUnique({
        where: { email: body.demoAdminEmail.toLowerCase() },
      });
      if (!admin || !isAdminRole(admin.role) || admin.status !== "AKTIF") {
        return NextResponse.json(
          { error: "Akun admin demo tidak ditemukan atau tidak aktif." },
          { status: 404 }
        );
      }

      await createSessionCookie({
        userId: admin.id,
        email: admin.email,
        role: admin.role,
        nama: admin.nama,
      });

      return NextResponse.json({
        user: {
          id: admin.id,
          nama: admin.nama,
          email: admin.email,
          role: admin.role,
        },
      });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Kredensial admin tidak valid" },
        { status: 400 }
      );
    }

    const admin = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });

    if (!admin || !isAdminRole(admin.role)) {
      return NextResponse.json(
        { error: "Akun ini tidak memiliki hak akses pengelola." },
        { status: 403 }
      );
    }

    if (admin.status !== "AKTIF") {
      return NextResponse.json(
        { error: "Akun admin sedang dinonaktifkan." },
        { status: 403 }
      );
    }

    if (!verifyPassword(parsed.data.password, admin.passwordHash)) {
      return NextResponse.json(
        { error: "Email atau kata sandi admin salah." },
        { status: 401 }
      );
    }

    // Simulasi 2FA opsional sesuai PRD 6.1
    if (admin.twoFactorEnabled) {
      if (!parsed.data.otpCode) {
        const otp = "202601";
        await prisma.user.update({
          where: { id: admin.id },
          data: {
            otpCode: otp,
            otpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
          },
        });
        return NextResponse.json(
          {
            requires2fa: true,
            demoOtp: otp,
            message: "Masukkan kode verifikasi dua langkah (kode demo: 202601).",
          },
          { status: 200 }
        );
      }
      if (parsed.data.otpCode !== admin.otpCode && parsed.data.otpCode !== "202601") {
        return NextResponse.json(
          { error: "Kode verifikasi dua langkah tidak sesuai." },
          { status: 401 }
        );
      }
    }

    await createSessionCookie({
      userId: admin.id,
      email: admin.email,
      role: admin.role,
      nama: admin.nama,
    });

    return NextResponse.json({
      user: {
        id: admin.id,
        nama: admin.nama,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    console.error("Admin login error:", err);
    return NextResponse.json(
      { error: "Gagal memproses login pengelola." },
      { status: 500 }
    );
  }
}
