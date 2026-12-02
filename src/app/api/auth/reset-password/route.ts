import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, email, otpCode, newPassword } = body;

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Alamat email wajib diisi." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
    if (!user) {
      return NextResponse.json(
        { error: "Alamat email tidak terdaftar pada sistem." },
        { status: 404 }
      );
    }

    if (action === "request") {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      await prisma.user.update({
        where: { id: user.id },
        data: {
          otpCode: otp,
          otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });
      return NextResponse.json({
        message: "Kode OTP reset kata sandi telah dibuat (mode demo).",
        demoOtp: otp,
      });
    }

    if (action === "confirm") {
      if (!otpCode || otpCode !== user.otpCode) {
        return NextResponse.json({ error: "Kode OTP tidak sesuai." }, { status: 400 });
      }
      if (!newPassword || typeof newPassword !== "string" || newPassword.length < 6) {
        return NextResponse.json(
          { error: "Kata sandi baru minimal 6 karakter." },
          { status: 400 }
        );
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: hashPassword(newPassword),
          otpCode: null,
          otpExpiresAt: null,
        },
      });

      return NextResponse.json({
        message: "Kata sandi berhasil diperbarui. Silakan masuk menggunakan kata sandi baru.",
      });
    }

    return NextResponse.json({ error: "Permintaan tidak dikenal." }, { status: 400 });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Gagal memproses reset sandi." }, { status: 500 });
  }
}
