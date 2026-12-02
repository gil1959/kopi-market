import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, hashPassword } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data registrasi tidak valid" },
        { status: 400 }
      );
    }

    const { nama, email, noHp, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Alamat email sudah terdaftar. Silakan masuk menggunakan akun Anda." },
        { status: 409 }
      );
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const user = await prisma.user.create({
      data: {
        nama,
        email: normalizedEmail,
        noHp,
        passwordHash: hashPassword(password),
        role: "CUSTOMER",
        status: "AKTIF",
        otpCode,
        otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        tipe: "WELCOME",
        judul: "Selamat Datang di Titip Kopi",
        isi: `Akun Anda telah aktif. Kode verifikasi demo Anda adalah ${otpCode}.`,
        kanal: "IN_APP",
      },
    });

    await createSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
      nama: user.nama,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          nama: user.nama,
          email: user.email,
          noHp: user.noHp,
          role: user.role,
        },
        demoOtp: otpCode,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Terjadi kendala saat membuat akun baru." },
      { status: 500 }
    );
  }
}
