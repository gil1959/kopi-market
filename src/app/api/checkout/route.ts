import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validators";
import {
  computeAvailableStock,
  getTieredUnitPrice,
  notifyAdmins,
  notifyCustomer,
} from "@/lib/order-state";
import { calculateServiceFee, getSystemConfig } from "@/lib/settings";
import { generateOrderNumber } from "@/lib/format";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Wajib masuk atau mendaftar terlebih dahulu sebelum melanjutkan checkout." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ketiga kolom Format Pemesanan (Nama Pemesan, Outlet Tujuan, Detail Pesanan) wajib diisi lengkap.",
        },
        { status: 400 }
      );
    }

    const { namaPemesan, outletTujuan, catatanPesanan, voucherCode, itemFormats } = parsed.data;
    const config = await getSystemConfig();

    const cart = await prisma.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            variant: { include: { product: { include: { category: true } } } },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return NextResponse.json(
        { error: "Keranjang belanja Anda masih kosong." },
        { status: 400 }
      );
    }

    const itemFormatMap = new Map(
      (itemFormats || []).map((f) => [f.cartItemId, f])
    );

    const createdOrder = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const preparedItems: Array<{
        variantId: string;
        productName: string;
        variantName: string;
        sku: string;
        qty: number;
        hargaSatuan: number;
        subtotal: number;
        categoryId: string;
        parentCategoryId: string | null;
        productId: string;
        namaPemesan: string;
        outletTujuan: string;
        catatanPesanan: string;
      }> = [];

      for (const item of cart.items) {
        const freshVariant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          include: { product: { include: { category: true } } },
        });
        if (!freshVariant || freshVariant.product.status !== "AKTIF" || freshVariant.product.deletedAt) {
          throw new Error(`Produk ${item.variant.product.nama} sudah tidak tersedia.`);
        }

        const available = computeAvailableStock(
          freshVariant.stok,
          freshVariant.reservedStok
        );
        if (available < item.qty) {
          throw new Error(
            `Stok ${freshVariant.product.nama} (${freshVariant.namaVarian}) tersisa ${available} unit.`
          );
        }

        const unitPrice = getTieredUnitPrice(
          freshVariant.harga,
          item.qty,
          freshVariant.tierPricingJson
        );
        const lineSubtotal = unitPrice * item.qty;
        subtotal += lineSubtotal;

        const customFmt = itemFormatMap.get(item.id);
        const finalNama = (customFmt?.namaPemesan || item.namaPemesan || namaPemesan).trim();
        const finalOutlet = (customFmt?.outletTujuan || item.outletTujuan || outletTujuan).trim();
        const finalCatatan = (customFmt?.catatanPesanan || item.catatanPesanan || catatanPesanan).trim();

        if (finalNama.length < 2 || finalOutlet.length < 2 || finalCatatan.length < 4) {
          throw new Error(
            `Format pemesanan untuk ${freshVariant.product.nama} belum lengkap. Pastikan Nama, Outlet, dan Detail Pesanan terisi.`
          );
        }

        preparedItems.push({
          variantId: freshVariant.id,
          productName: freshVariant.product.nama,
          variantName: freshVariant.namaVarian,
          sku: freshVariant.sku,
          qty: item.qty,
          hargaSatuan: unitPrice,
          subtotal: lineSubtotal,
          categoryId: freshVariant.product.categoryId,
          parentCategoryId: freshVariant.product.category.parentId,
          productId: freshVariant.product.id,
          namaPemesan: finalNama,
          outletTujuan: finalOutlet,
          catatanPesanan: finalCatatan,
        });
      }

      // Validasi Voucher opsional
      let diskon = 0;
      let appliedVoucherCode: string | null = null;
      if (voucherCode && voucherCode.trim()) {
        const codeUpper = voucherCode.trim().toUpperCase();
        const voucher = await tx.voucher.findUnique({ where: { kode: codeUpper } });
        const now = new Date();

        if (!voucher || voucher.status !== "AKTIF") {
          throw new Error("Kode voucher tidak ditemukan atau tidak aktif.");
        }
        if (now < voucher.berlakuDari || now > voucher.berlakuSampai) {
          throw new Error("Masa berlaku voucher sudah habis atau belum dimulai.");
        }
        if (voucher.terpakai >= voucher.kuota) {
          throw new Error("Kuota penggunaan voucher telah habis.");
        }
        if (subtotal < voucher.minPembelian) {
          throw new Error(
            `Minimum pembelian untuk voucher ini adalah Rp ${voucher.minPembelian.toLocaleString("id-ID")}.`
          );
        }

        let eligibleSubtotal = subtotal;
        if (voucher.productId) {
          eligibleSubtotal = preparedItems
            .filter((i) => i.productId === voucher.productId)
            .reduce((s, i) => s + i.subtotal, 0);
        } else if (voucher.categoryId) {
          eligibleSubtotal = preparedItems
            .filter(
              (i) =>
                i.categoryId === voucher.categoryId ||
                i.parentCategoryId === voucher.categoryId
            )
            .reduce((s, i) => s + i.subtotal, 0);
        }

        if (eligibleSubtotal <= 0) {
          throw new Error("Voucher tidak berlaku untuk produk pada keranjang Anda.");
        }

        if (voucher.jenisDiskon === "PERSENTASE") {
          diskon = Math.round((eligibleSubtotal * voucher.nilai) / 100);
        } else {
          diskon = Math.min(eligibleSubtotal, voucher.nilai);
        }

        appliedVoucherCode = voucher.kode;
        await tx.voucher.update({
          where: { id: voucher.id },
          data: { terpakai: { increment: 1 } },
        });
      }

      const biayaLayanan = calculateServiceFee(subtotal, config);
      const total = Math.max(0, subtotal + biayaLayanan - diskon);
      const orderNumber = generateOrderNumber();
      const paymentExpiresAt = new Date(
        Date.now() + config.paymentExpiryHours * 60 * 60 * 1000
      );

      // Reservasi stok atomik
      for (const item of preparedItems) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { reservedStok: { increment: item.qty } },
        });
        await tx.stockHistory.create({
          data: {
            variantId: item.variantId,
            jenisPerubahan: "RESERVASI",
            jumlah: item.qty,
            alasan: `Reservasi stok sementara untuk pesanan ${orderNumber}`,
          },
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: user.id,
          namaPemesan,
          outletTujuan,
          catatanPesanan,
          status: "MENUNGGU_PEMBAYARAN",
          subtotal,
          biayaLayanan,
          diskon,
          voucherCode: appliedVoucherCode,
          total,
          paymentExpiresAt,
          items: {
            create: preparedItems.map((i) => ({
              variantId: i.variantId,
              productName: i.productName,
              variantName: i.variantName,
              sku: i.sku,
              qty: i.qty,
              hargaSatuan: i.hargaSatuan,
              subtotal: i.subtotal,
              namaPemesan: i.namaPemesan,
              outletTujuan: i.outletTujuan,
              catatanPesanan: i.catatanPesanan,
            })),
          },
          statusHistory: {
            create: {
              status: "MENUNGGU_PEMBAYARAN",
              keterangan: `Pesanan dibuat untuk ${namaPemesan} di ${outletTujuan}. Stok telah direservasi.`,
              actorType: "CUSTOMER",
              actorName: user.nama,
            },
          },
        },
        include: { items: true },
      });

      // Kosongkan keranjang setelah pesanan dibuat
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return order;
    });

    await notifyCustomer({
      userId: user.id,
      tipe: "ORDER_CREATED",
      judul: "Pesanan Menunggu Pembayaran",
      isi: config.notificationTemplates.orderBaru.replace(
        "{orderNumber}",
        createdOrder.orderNumber
      ),
      orderNumber: createdOrder.orderNumber,
    });

    await notifyAdmins({
      tipe: "NEW_ORDER",
      judul: "Pesanan Baru Masuk",
      isi: `Pesanan ${createdOrder.orderNumber} atas nama ${createdOrder.namaPemesan} untuk ${createdOrder.outletTujuan} menunggu pembayaran.`,
      orderNumber: createdOrder.orderNumber,
    });

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memproses checkout.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
