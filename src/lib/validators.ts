import { z } from "zod";

export const formatPemesananSchema = z.object({
  namaPemesan: z
    .string()
    .trim()
    .min(2, "Nama pemesan wajib diisi minimal 2 karakter"),
  outletTujuan: z
    .string()
    .trim()
    .min(2, "Outlet tujuan wajib diisi dengan jelas"),
  catatanPesanan: z
    .string()
    .trim()
    .min(4, "Detail pesanan beserta ukuran wajib diisi dengan jelas"),
});

export const registerSchema = z.object({
  nama: z.string().trim().min(2, "Nama lengkap wajib diisi"),
  email: z.string().trim().email("Format email tidak valid"),
  noHp: z.string().trim().min(9, "Nomor telepon wajib diisi dengan benar"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
  otpCode: z.string().optional(),
});

export const cartAddSchema = z.object({
  variantId: z.string().min(1, "Varian produk wajib dipilih"),
  qty: z.number().int().min(1, "Jumlah minimal 1"),
  namaPemesan: z.string().trim().optional(),
  outletTujuan: z.string().trim().optional(),
  catatanPesanan: z.string().trim().optional(),
});

export const checkoutSchema = z.object({
  namaPemesan: z.string().trim().min(2, "Nama pemesan wajib diisi"),
  outletTujuan: z.string().trim().min(2, "Outlet tujuan wajib diisi"),
  catatanPesanan: z.string().trim().min(4, "Detail pesanan wajib diisi dengan ukuran jelas"),
  voucherCode: z.string().trim().optional(),
  itemFormats: z
    .array(
      z.object({
        cartItemId: z.string(),
        namaPemesan: z.string().trim().min(2, "Nama pemesan item wajib diisi"),
        outletTujuan: z.string().trim().min(2, "Outlet tujuan item wajib diisi"),
        catatanPesanan: z.string().trim().min(4, "Detail pesanan item wajib diisi"),
      })
    )
    .optional(),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  orderId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  komentar: z.string().trim().min(5, "Ulasan minimal 5 karakter"),
});
