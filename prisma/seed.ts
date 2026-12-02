import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
import { DEFAULT_SYSTEM_CONFIG } from "../src/lib/settings";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("Memulai pengisian data katalog kopi kafe Titip Kopi...");

  await prisma.notification.deleteMany();
  await prisma.review.deleteMany();
  await prisma.orderFormatLog.deleteMany();
  await prisma.orderStatusHistory.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.stockHistory.deleteMany();
  await prisma.voucher.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.systemSetting.deleteMany();
  await prisma.user.deleteMany();

  await prisma.systemSetting.create({
    data: {
      key: "MAIN_CONFIG",
      valueJson: JSON.stringify(DEFAULT_SYSTEM_CONFIG),
    },
  });

  const superAdmin = await prisma.user.create({
    data: {
      nama: "Rendra Mahendra",
      email: "owner@titipkopi.id",
      noHp: "081210001001",
      passwordHash: hashPassword("AdminKopi2026!"),
      role: "SUPER_ADMIN",
      status: "AKTIF",
      twoFactorEnabled: false,
    },
  });

  await prisma.user.create({
    data: {
      nama: "Nadia Kusuma",
      email: "produk@titipkopi.id",
      noHp: "081210001002",
      passwordHash: hashPassword("AdminKopi2026!"),
      role: "ADMIN_PRODUK",
      status: "AKTIF",
    },
  });

  await prisma.user.create({
    data: {
      nama: "Dimas Pratama",
      email: "pesanan@titipkopi.id",
      noHp: "081210001003",
      passwordHash: hashPassword("AdminKopi2026!"),
      role: "ADMIN_PESANAN",
      status: "AKTIF",
    },
  });

  const customerBudi = await prisma.user.create({
    data: {
      nama: "Budi Santoso",
      email: "budi@contoh.id",
      noHp: "081388002211",
      passwordHash: hashPassword("KopiNikmat2026!"),
      role: "CUSTOMER",
      status: "AKTIF",
      alamatJson: JSON.stringify([
        {
          id: "out1",
          label: "Kopi Kenangan GI",
          outlet: "Kopi Kenangan Grand Indonesia, Jakarta Pusat",
          catatan: "Titip atas nama Budi, sedikit es",
        },
        {
          id: "out2",
          label: "Fore Senopati",
          outlet: "Fore Coffee Senopati, Jakarta Selatan",
          catatan: "Ambil jam istirahat siang",
        },
      ]),
    },
  });

  const customerSiti = await prisma.user.create({
    data: {
      nama: "Siti Rahmawati",
      email: "siti@contoh.id",
      noHp: "081599004422",
      passwordHash: hashPassword("KopiNikmat2026!"),
      role: "CUSTOMER",
      status: "AKTIF",
      alamatJson: JSON.stringify([
        {
          id: "out3",
          label: "Tomoro Sudirman",
          outlet: "Tomoro Coffee Sudirman, Jakarta Pusat",
          catatan: "Titip di rak pengambilan depan",
        },
      ]),
    },
  });

  const customerArif = await prisma.user.create({
    data: {
      nama: "Arif Wijaya",
      email: "arif@contoh.id",
      noHp: "081744008833",
      passwordHash: hashPassword("KopiNikmat2026!"),
      role: "CUSTOMER",
      status: "AKTIF",
      alamatJson: JSON.stringify([
        {
          id: "out4",
          label: "Tuku Cipete",
          outlet: "Toko Kopi Tuku Cipete, Jakarta Selatan",
          catatan: "Simpan di tas pendingin",
        },
      ]),
    },
  });

  // Kategori Menu Kopi Kafe Populer
  const catKopiSusu = await prisma.category.create({
    data: { nama: "Kopi Susu Gula Aren", slug: "kopi_susu_gula_aren", status: "AKTIF" },
  });
  const catKopken = await prisma.category.create({
    data: {
      nama: "Kopi Kenangan",
      slug: "kopi_kenangan",
      parentId: catKopiSusu.id,
      status: "AKTIF",
    },
  });
  const catTuku = await prisma.category.create({
    data: {
      nama: "Toko Kopi Tuku",
      slug: "toko_kopi_tuku",
      parentId: catKopiSusu.id,
      status: "AKTIF",
    },
  });
  const catSignature = await prisma.category.create({
    data: { nama: "Signature Latte", slug: "signature_latte", status: "AKTIF" },
  });
  const catFore = await prisma.category.create({
    data: {
      nama: "Fore Coffee",
      slug: "fore_coffee",
      parentId: catSignature.id,
      status: "AKTIF",
    },
  });
  const catTomoro = await prisma.category.create({
    data: {
      nama: "Tomoro Coffee",
      slug: "tomoro_coffee",
      parentId: catSignature.id,
      status: "AKTIF",
    },
  });
  const catStarbucks = await prisma.category.create({
    data: { nama: "Starbucks", slug: "starbucks", status: "AKTIF" },
  });
  const catMatcha = await prisma.category.create({
    data: { nama: "Matcha dan Fusion", slug: "matcha_dan_fusion", status: "AKTIF" },
  });

  // 8 Produk Kopi Kafe Populer (Kopi Kenangan, Fore, Tomoro, Tuku, Starbucks, Janji Jiwa)
  const prodKopken = await prisma.product.create({
    data: {
      nama: "Kopi Kenangan Mantan",
      slug: "kopi_kenangan_mantan",
      sku: "KFK.KKN.MNT",
      categoryId: catKopken.id,
      deskripsi:
        "Menu andalan Kopi Kenangan berbahan espresso pilihan, susu segar, dan gula aren murni khas Indonesia. Dipesan langsung saat antrean kafe dibuka agar tetap dingin dan nikmat.",
      satuan: "cup",
      gambar: "/images/cafe-kenangan-mantan.jpg",
      status: "AKTIF",
      isNew: true,
      isFeatured: true,
      createdById: superAdmin.id,
      variants: {
        create: [
          {
            namaVarian: "Regular Dingin Es Normal",
            sku: "KFK.KKN.MNT.REG",
            harga: 22000,
            hargaCoret: 25000,
            stok: 35,
            reservedStok: 2,
            lowStockThreshold: 6,
            tierPricingJson: JSON.stringify([{ minQty: 4, harga: 20000 }]),
          },
          {
            namaVarian: "Large Dingin Es Normal",
            sku: "KFK.KKN.MNT.LRG",
            harga: 28000,
            stok: 24,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
          {
            namaVarian: "Regular Sedikit Gula Sedikit Es",
            sku: "KFK.KKN.MNT.LES",
            harga: 22000,
            stok: 18,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
          {
            namaVarian: "Botol Literan 1 Liter",
            sku: "KFK.KKN.MNT.1L",
            harga: 85000,
            hargaCoret: 95000,
            stok: 4,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const prodButterscotch = await prisma.product.create({
    data: {
      nama: "Butterscotch Sea Salt Latte Fore",
      slug: "butterscotch_sea_salt_latte_fore",
      sku: "KFK.FOR.BTS",
      categoryId: catFore.id,
      deskripsi:
        "Perpaduan espresso Arabika Fore Coffee, sirup butterscotch harum, dan krim sea salt gurih lembut di lapisan atas. Favorit pelanggan untuk teman kerja siang hari.",
      satuan: "cup",
      gambar: "/images/cafe-butterscotch-fore.jpg",
      status: "AKTIF",
      isNew: true,
      isFeatured: true,
      createdById: superAdmin.id,
      variants: {
        create: [
          {
            namaVarian: "Regular Dingin",
            sku: "KFK.FOR.BTS.REG",
            harga: 33000,
            hargaCoret: 36000,
            stok: 22,
            reservedStok: 1,
            lowStockThreshold: 5,
            tierPricingJson: JSON.stringify([{ minQty: 3, harga: 31000 }]),
          },
          {
            namaVarian: "Large Dingin",
            sku: "KFK.FOR.BTS.LRG",
            harga: 39000,
            stok: 14,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
          {
            namaVarian: "Regular Oat Milk",
            sku: "KFK.FOR.BTS.OAT",
            harga: 42000,
            stok: 3,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const prodTomoroAren = await prisma.product.create({
    data: {
      nama: "Tomoro Aren Latte Signature",
      slug: "tomoro_aren_latte_signature",
      sku: "KFK.TMR.ARN",
      categoryId: catTomoro.id,
      deskripsi:
        "Kopi susu gula aren khas Tomoro Coffee memakai 100 persen biji Arabika segar dengan sentuhan karamel aren yang seimbang dan tekstur susu halus.",
      satuan: "cup",
      gambar: "/images/cafe-aren-tomoro.jpg",
      status: "AKTIF",
      isNew: false,
      isFeatured: true,
      createdById: superAdmin.id,
      variants: {
        create: [
          {
            namaVarian: "Regular Dingin",
            sku: "KFK.TMR.ARN.REG",
            harga: 21000,
            stok: 30,
            reservedStok: 0,
            lowStockThreshold: 6,
            tierPricingJson: JSON.stringify([{ minQty: 5, harga: 19000 }]),
          },
          {
            namaVarian: "Large Dingin",
            sku: "KFK.TMR.ARN.LRG",
            harga: 26000,
            stok: 19,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
          {
            namaVarian: "Regular Oatside Milk",
            sku: "KFK.TMR.ARN.OAT",
            harga: 31000,
            stok: 10,
            reservedStok: 0,
            lowStockThreshold: 4,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const prodTuku = await prisma.product.create({
    data: {
      nama: "Es Kopi Susu Tetangga Tuku",
      slug: "es_kopi_susu_tetangga_tuku",
      sku: "KFK.TKU.TTG",
      categoryId: catTuku.id,
      deskripsi:
        "Kopi susu legendaris Toko Kopi Tuku dengan keseimbangan espresso mantap, krimer lembut, dan gula aren wangi. Tersedia dalam gelas harian maupun botol satu liter.",
      satuan: "cup",
      gambar: "/images/cafe-tuku-tetangga.jpg",
      status: "AKTIF",
      isNew: true,
      isFeatured: true,
      createdById: superAdmin.id,
      variants: {
        create: [
          {
            namaVarian: "Regular Dingin",
            sku: "KFK.TKU.TTG.REG",
            harga: 23000,
            stok: 28,
            reservedStok: 1,
            lowStockThreshold: 6,
          },
          {
            namaVarian: "Regular Sedikit Gula",
            sku: "KFK.TKU.TTG.LES",
            harga: 23000,
            stok: 20,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
          {
            namaVarian: "Tukuliter Botol 1 Liter",
            sku: "KFK.TKU.TTG.1L",
            harga: 88000,
            hargaCoret: 95000,
            stok: 12,
            reservedStok: 0,
            lowStockThreshold: 5,
            tierPricingJson: JSON.stringify([{ minQty: 3, harga: 82000 }]),
          },
        ],
      },
    },
    include: { variants: true },
  });

  const prodCaramel = await prisma.product.create({
    data: {
      nama: "Iced Caramel Macchiato Starbucks",
      slug: "iced_caramel_macchiato_starbucks",
      sku: "KFK.SBX.CRM",
      categoryId: catStarbucks.id,
      deskripsi:
        "Espresso khas Starbucks dituang perlahan di atas susu dingin beraroma vanila lalu ditutup saus karamel manis gurih. Cocok untuk pesanan rapat kantor maupun hadiah rekan kerja.",
      satuan: "cup",
      gambar: "/images/cafe-caramel-macchiato.jpg",
      status: "AKTIF",
      isNew: false,
      isFeatured: true,
      createdById: superAdmin.id,
      variants: {
        create: [
          {
            namaVarian: "Tall Dingin",
            sku: "KFK.SBX.CRM.TLL",
            harga: 56000,
            stok: 14,
            reservedStok: 0,
            lowStockThreshold: 4,
          },
          {
            namaVarian: "Grande Dingin",
            sku: "KFK.SBX.CRM.GRD",
            harga: 62000,
            hargaCoret: 66000,
            stok: 4,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
          {
            namaVarian: "Venti Dingin",
            sku: "KFK.SBX.CRM.VNT",
            harga: 68000,
            stok: 8,
            reservedStok: 0,
            lowStockThreshold: 3,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const prodJanjiJiwa = await prisma.product.create({
    data: {
      nama: "Es Kopi Susu Klasik Janji Jiwa",
      slug: "es_kopi_susu_klasik_janji_jiwa",
      sku: "KFK.JNJ.KLS",
      categoryId: catKopiSusu.id,
      deskripsi:
        "Racikan klasik Janji Jiwa dengan espresso rumah sangrai lokal, susu segar dingin, dan gula aren organik. Rasa kopi terasa kuat namun tetap ramah di lidah.",
      satuan: "cup",
      gambar: "/images/cafe-janji-jiwa-aren.jpg",
      status: "AKTIF",
      isNew: false,
      isFeatured: true,
      createdById: superAdmin.id,
      variants: {
        create: [
          {
            namaVarian: "Regular Dingin",
            sku: "KFK.JNJ.KLS.REG",
            harga: 21000,
            stok: 25,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
          {
            namaVarian: "Large Dingin",
            sku: "KFK.JNJ.KLS.LRG",
            harga: 27000,
            stok: 16,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const prodMatcha = await prisma.product.create({
    data: {
      nama: "Iced Matcha Espresso Fusion",
      slug: "iced_matcha_espresso_fusion",
      sku: "KFK.MTC.FUS",
      categoryId: catMatcha.id,
      deskripsi:
        "Tiga lapisan visual memukau dari matcha Jepang otentik, susu segar dingin, dan satu shot espresso hangat di atasnya. Pilihan tepat untuk pecinta teh hijau sekaligus kopi.",
      satuan: "cup",
      gambar: "/images/cafe-matcha-espresso.jpg",
      status: "AKTIF",
      isNew: true,
      isFeatured: false,
      createdById: superAdmin.id,
      variants: {
        create: [
          {
            namaVarian: "Regular Dingin",
            sku: "KFK.MTC.FUS.REG",
            harga: 34000,
            stok: 18,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
          {
            namaVarian: "Large Dingin Oat Milk",
            sku: "KFK.MTC.FUS.OAT",
            harga: 44000,
            stok: 2,
            reservedStok: 0,
            lowStockThreshold: 6,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const prodSpanish = await prisma.product.create({
    data: {
      nama: "Spanish Latte Creamy Kenangan",
      slug: "spanish_latte_creamy_kenangan",
      sku: "KFK.KKN.SPN",
      categoryId: catKopken.id,
      deskripsi:
        "Espresso ganda berpadu susu segar dan sentuhan susu kental manis yang menghasilkan rasa creamy lembut tanpa rasa pahit berlebihan.",
      satuan: "cup",
      gambar: "/images/cafe-spanish-latte.jpg",
      status: "AKTIF",
      isNew: false,
      isFeatured: false,
      createdById: superAdmin.id,
      variants: {
        create: [
          {
            namaVarian: "Regular Dingin",
            sku: "KFK.KKN.SPN.REG",
            harga: 25000,
            stok: 20,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
          {
            namaVarian: "Large Dingin",
            sku: "KFK.KKN.SPN.LRG",
            harga: 31000,
            stok: 14,
            reservedStok: 0,
            lowStockThreshold: 5,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const allVariants = [
    ...prodKopken.variants,
    ...prodButterscotch.variants,
    ...prodTomoroAren.variants,
    ...prodTuku.variants,
    ...prodCaramel.variants,
    ...prodJanjiJiwa.variants,
    ...prodMatcha.variants,
    ...prodSpanish.variants,
  ];

  await prisma.stockHistory.createMany({
    data: allVariants.map((v) => ({
      variantId: v.id,
      jenisPerubahan: "MASUK",
      jumlah: v.stok,
      alasan: "Kuota awal harian edisi kafe",
      adminId: superAdmin.id,
    })),
  });

  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  await prisma.voucher.createMany({
    data: [
      {
        kode: "KOPIBARU",
        jenisDiskon: "PERSENTASE",
        nilai: 10,
        minPembelian: 40000,
        kuota: 100,
        terpakai: 14,
        berlakuDari: lastWeek,
        berlakuSampai: nextMonth,
        status: "AKTIF",
      },
      {
        kode: "TITIPHEMAT",
        jenisDiskon: "NOMINAL",
        nilai: 10000,
        minPembelian: 60000,
        kuota: 50,
        terpakai: 8,
        berlakuDari: lastWeek,
        berlakuSampai: nextMonth,
        status: "AKTIF",
      },
      {
        kode: "KOPKEN15",
        jenisDiskon: "PERSENTASE",
        nilai: 15,
        minPembelian: 50000,
        kuota: 40,
        terpakai: 5,
        berlakuDari: lastWeek,
        berlakuSampai: nextMonth,
        categoryId: catKopiSusu.id,
        status: "AKTIF",
      },
    ],
  });

  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const hoursFromNow = (h: number) => new Date(now.getTime() + h * 60 * 60 * 1000);

  const ord1 = await prisma.order.create({
    data: {
      orderNumber: "JTK.20261124.1001",
      userId: customerBudi.id,
      namaPemesan: "Budi Santoso",
      outletTujuan: "Kopi Kenangan Grand Indonesia, Jakarta Pusat",
      catatanPesanan: "Kopi Kenangan Mantan Regular Dingin 2 cup, sedikit es",
      status: "DITERIMA_SELESAI",
      subtotal: 44000,
      biayaLayanan: 5000,
      diskon: 4400,
      voucherCode: "KOPIBARU",
      total: 44600,
      paymentExpiresAt: daysAgo(7),
      catatanAdmin: "Sudah diambil pelanggan di konter Kopi Kenangan GI",
      createdAt: daysAgo(8),
      items: {
        create: [
          {
            variantId: prodKopken.variants[0].id,
            productName: prodKopken.nama,
            variantName: prodKopken.variants[0].namaVarian,
            sku: prodKopken.variants[0].sku,
            qty: 2,
            hargaSatuan: 22000,
            subtotal: 44000,
            namaPemesan: "Budi Santoso",
            outletTujuan: "Kopi Kenangan Grand Indonesia, Jakarta Pusat",
            catatanPesanan: "Kopi Kenangan Mantan Regular Dingin 2 cup, sedikit es",
          },
        ],
      },
      payments: {
        create: [
          {
            metode: "QRIS",
            gatewayRefId: "PAY.QRIS.881001",
            jumlah: 44600,
            status: "PAID",
            catatan: "Pembayaran QRIS terverifikasi otomatis",
            waktu: daysAgo(8),
          },
        ],
      },
      statusHistory: {
        create: [
          {
            status: "MENUNGGU_PEMBAYARAN",
            keterangan: "Pesanan dibuat oleh pelanggan dan kuota direservasi.",
            actorType: "CUSTOMER",
            actorName: "Budi Santoso",
            waktu: daysAgo(8),
          },
          {
            status: "PEMBAYARAN_DIKONFIRMASI",
            keterangan: "Pembayaran QRIS diterima otomatis.",
            actorType: "SYSTEM",
            actorName: "Gateway Pembayaran",
            waktu: daysAgo(8),
          },
          {
            status: "DIPROSES",
            keterangan: "Admin memesan minuman langsung di konter Kopi Kenangan.",
            actorType: "ADMIN",
            actorName: "Rendra Mahendra",
            waktu: daysAgo(7),
          },
          {
            status: "DIKEMAS",
            keterangan: "Minuman selesai dikemas dengan segel rapat dan label nama.",
            actorType: "ADMIN",
            actorName: "Rendra Mahendra",
            waktu: daysAgo(7),
          },
          {
            status: "DITITIPKAN_KE_OUTLET",
            keterangan: "Pesanan dititipkan di Kopi Kenangan Grand Indonesia.",
            actorType: "ADMIN",
            actorName: "Dimas Pratama",
            waktu: daysAgo(6),
          },
          {
            status: "DITERIMA_SELESAI",
            keterangan: "Pelanggan mengonfirmasi minuman diterima dalam kondisi dingin.",
            actorType: "CUSTOMER",
            actorName: "Budi Santoso",
            waktu: daysAgo(6),
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "JTK.20261129.1002",
      userId: customerBudi.id,
      namaPemesan: "Budi Santoso",
      outletTujuan: "Fore Coffee Senopati, Jakarta Selatan",
      catatanPesanan: "Butterscotch Sea Salt Latte Regular 1 cup + Tuku Tetangga Botol 1 Liter",
      status: "DITITIPKAN_KE_OUTLET",
      subtotal: 121000,
      biayaLayanan: 5000,
      diskon: 0,
      total: 126000,
      paymentExpiresAt: daysAgo(2),
      catatanAdmin: "Disimpan di konter pick up Fore Senopati pukul 11.15 WIB",
      createdAt: daysAgo(3),
      items: {
        create: [
          {
            variantId: prodButterscotch.variants[0].id,
            productName: prodButterscotch.nama,
            variantName: prodButterscotch.variants[0].namaVarian,
            sku: prodButterscotch.variants[0].sku,
            qty: 1,
            hargaSatuan: 33000,
            subtotal: 33000,
            namaPemesan: "Budi Santoso",
            outletTujuan: "Fore Coffee Senopati, Jakarta Selatan",
            catatanPesanan: "Butterscotch Sea Salt Latte Regular es normal",
          },
          {
            variantId: prodTuku.variants[2].id,
            productName: prodTuku.nama,
            variantName: prodTuku.variants[2].namaVarian,
            sku: prodTuku.variants[2].sku,
            qty: 1,
            hargaSatuan: 88000,
            subtotal: 88000,
            namaPemesan: "Budi Santoso",
            outletTujuan: "Fore Coffee Senopati, Jakarta Selatan",
            catatanPesanan: "Tukuliter Botol 1 Liter dingin",
          },
        ],
      },
      payments: {
        create: [
          {
            metode: "VA_BCA",
            gatewayRefId: "PAY.VABCA.881002",
            jumlah: 126000,
            status: "PAID",
            catatan: "Transfer Virtual Account BCA lunas",
            waktu: daysAgo(3),
          },
        ],
      },
      statusHistory: {
        create: [
          {
            status: "MENUNGGU_PEMBAYARAN",
            keterangan: "Pesanan dibuat dan menunggu pembayaran.",
            actorType: "CUSTOMER",
            actorName: "Budi Santoso",
            waktu: daysAgo(3),
          },
          {
            status: "PEMBAYARAN_DIKONFIRMASI",
            keterangan: "Pembayaran Virtual Account BCA terverifikasi.",
            actorType: "SYSTEM",
            actorName: "Gateway Pembayaran",
            waktu: daysAgo(3),
          },
          {
            status: "DIPROSES",
            keterangan: "Pesanan sedang diracik barista.",
            actorType: "ADMIN",
            actorName: "Dimas Pratama",
            waktu: daysAgo(2),
          },
          {
            status: "DIKEMAS",
            keterangan: "Pesanan dikemas dalam kantong penahan dingin.",
            actorType: "ADMIN",
            actorName: "Dimas Pratama",
            waktu: daysAgo(2),
          },
          {
            status: "DITITIPKAN_KE_OUTLET",
            keterangan: "Pesanan telah dititipkan ke Fore Coffee Senopati.",
            actorType: "ADMIN",
            actorName: "Dimas Pratama",
            waktu: daysAgo(1),
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "JTK.20261202.1003",
      userId: customerBudi.id,
      namaPemesan: "Budi Santoso",
      outletTujuan: "Kopi Kenangan Grand Indonesia, Jakarta Pusat",
      catatanPesanan: "Butterscotch Sea Salt Latte Fore Regular Dingin 2 cup",
      status: "MENUNGGU_PEMBAYARAN",
      subtotal: 66000,
      biayaLayanan: 5000,
      diskon: 0,
      total: 71000,
      paymentExpiresAt: hoursFromNow(18),
      createdAt: now,
      items: {
        create: [
          {
            variantId: prodButterscotch.variants[0].id,
            productName: prodButterscotch.nama,
            variantName: prodButterscotch.variants[0].namaVarian,
            sku: prodButterscotch.variants[0].sku,
            qty: 2,
            hargaSatuan: 33000,
            subtotal: 66000,
            namaPemesan: "Budi Santoso",
            outletTujuan: "Kopi Kenangan Grand Indonesia, Jakarta Pusat",
            catatanPesanan: "Butterscotch Sea Salt Latte Fore Regular Dingin 2 cup",
          },
        ],
      },
      payments: {
        create: [
          {
            metode: "QRIS",
            gatewayRefId: "PAY.QRIS.881003",
            jumlah: 71000,
            status: "PENDING",
            catatan: "Menunggu konfirmasi pembayaran pelanggan",
            waktu: now,
          },
        ],
      },
      statusHistory: {
        create: [
          {
            status: "MENUNGGU_PEMBAYARAN",
            keterangan: "Pesanan baru dibuat. Kuota 2 cup telah direservasi.",
            actorType: "CUSTOMER",
            actorName: "Budi Santoso",
            waktu: now,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "JTK.20261201.1004",
      userId: customerSiti.id,
      namaPemesan: "Siti Rahmawati",
      outletTujuan: "Tomoro Coffee Sudirman, Jakarta Pusat",
      catatanPesanan: "Tomoro Aren Latte Signature Large Dingin 3 cup untuk tim kantor",
      status: "DIPROSES",
      subtotal: 78000,
      biayaLayanan: 5000,
      diskon: 10000,
      voucherCode: "TITIPHEMAT",
      total: 73000,
      paymentExpiresAt: daysAgo(1),
      createdAt: daysAgo(1),
      items: {
        create: [
          {
            variantId: prodTomoroAren.variants[1].id,
            productName: prodTomoroAren.nama,
            variantName: prodTomoroAren.variants[1].namaVarian,
            sku: prodTomoroAren.variants[1].sku,
            qty: 3,
            hargaSatuan: 26000,
            subtotal: 78000,
            namaPemesan: "Siti Rahmawati",
            outletTujuan: "Tomoro Coffee Sudirman, Jakarta Pusat",
            catatanPesanan: "Tomoro Aren Latte Signature Large Dingin 3 cup",
          },
        ],
      },
      payments: {
        create: [
          {
            metode: "GOPAY",
            gatewayRefId: "PAY.GOPAY.881004",
            jumlah: 73000,
            status: "PAID",
            catatan: "Pembayaran GoPay berhasil",
            waktu: daysAgo(1),
          },
        ],
      },
      statusHistory: {
        create: [
          {
            status: "MENUNGGU_PEMBAYARAN",
            keterangan: "Pesanan dibuat oleh Siti Rahmawati.",
            actorType: "CUSTOMER",
            actorName: "Siti Rahmawati",
            waktu: daysAgo(1),
          },
          {
            status: "PEMBAYARAN_DIKONFIRMASI",
            keterangan: "Pembayaran GoPay dikonfirmasi otomatis.",
            actorType: "SYSTEM",
            actorName: "Gateway Pembayaran",
            waktu: daysAgo(1),
          },
          {
            status: "DIPROSES",
            keterangan: "Sedang dibelikan di Tomoro Coffee Sudirman.",
            actorType: "ADMIN",
            actorName: "Dimas Pratama",
            waktu: now,
          },
        ],
      },
    },
  });

  const ord5 = await prisma.order.create({
    data: {
      orderNumber: "JTK.20261127.1005",
      userId: customerArif.id,
      namaPemesan: "Arif Wijaya",
      outletTujuan: "Starbucks Plaza Indonesia, Jakarta Pusat",
      catatanPesanan: "Iced Caramel Macchiato Grande 2 cup extra caramel",
      status: "DITERIMA_SELESAI",
      subtotal: 124000,
      biayaLayanan: 5000,
      diskon: 0,
      total: 129000,
      paymentExpiresAt: daysAgo(4),
      createdAt: daysAgo(5),
      items: {
        create: [
          {
            variantId: prodCaramel.variants[1].id,
            productName: prodCaramel.nama,
            variantName: prodCaramel.variants[1].namaVarian,
            sku: prodCaramel.variants[1].sku,
            qty: 2,
            hargaSatuan: 62000,
            subtotal: 124000,
            namaPemesan: "Arif Wijaya",
            outletTujuan: "Starbucks Plaza Indonesia, Jakarta Pusat",
            catatanPesanan: "Iced Caramel Macchiato Grande 2 cup",
          },
        ],
      },
      payments: {
        create: [
          {
            metode: "VA_MANDIRI",
            gatewayRefId: "PAY.VAMND.881005",
            jumlah: 129000,
            status: "PAID",
            catatan: "Pembayaran Virtual Account Mandiri selesai",
            waktu: daysAgo(5),
          },
        ],
      },
      statusHistory: {
        create: [
          {
            status: "DITITIPKAN_KE_OUTLET",
            keterangan: "Dititipkan di Starbucks Plaza Indonesia.",
            actorType: "ADMIN",
            actorName: "Rendra Mahendra",
            waktu: daysAgo(4),
          },
          {
            status: "DITERIMA_SELESAI",
            keterangan: "Pesanan telah diambil pelanggan.",
            actorType: "CUSTOMER",
            actorName: "Arif Wijaya",
            waktu: daysAgo(4),
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "JTK.20261130.1006",
      userId: customerSiti.id,
      namaPemesan: "Siti Rahmawati",
      outletTujuan: "Fore Coffee Senopati, Jakarta Selatan",
      catatanPesanan: "Iced Matcha Espresso Fusion Large Oat Milk 2 cup",
      status: "RETUR_KOMPLAIN",
      subtotal: 88000,
      biayaLayanan: 5000,
      diskon: 0,
      total: 93000,
      paymentExpiresAt: daysAgo(2),
      catatanAdmin: "Menunggu konfirmasi penggantian cup atau refund",
      createdAt: daysAgo(2),
      items: {
        create: [
          {
            variantId: prodMatcha.variants[1].id,
            productName: prodMatcha.nama,
            variantName: prodMatcha.variants[1].namaVarian,
            sku: prodMatcha.variants[1].sku,
            qty: 2,
            hargaSatuan: 44000,
            subtotal: 88000,
            namaPemesan: "Siti Rahmawati",
            outletTujuan: "Fore Coffee Senopati, Jakarta Selatan",
            catatanPesanan: "Iced Matcha Espresso Fusion Large Oat Milk 2 cup",
          },
        ],
      },
      payments: {
        create: [
          {
            metode: "DANA",
            gatewayRefId: "PAY.DANA.881006",
            jumlah: 93000,
            status: "PAID",
            catatan: "Pembayaran DANA berhasil",
            waktu: daysAgo(2),
          },
        ],
      },
      statusHistory: {
        create: [
          {
            status: "DITERIMA_SELESAI",
            keterangan: "Pesanan diambil di Fore Coffee Senopati.",
            actorType: "CUSTOMER",
            actorName: "Siti Rahmawati",
            waktu: daysAgo(1),
          },
          {
            status: "RETUR_KOMPLAIN",
            keterangan: "Salah satu cup yang diterima memakai susu reguler bukan oat milk.",
            actorType: "CUSTOMER",
            actorName: "Siti Rahmawati",
            waktu: now,
          },
        ],
      },
    },
  });

  await prisma.review.createMany({
    data: [
      {
        productId: prodKopken.id,
        userId: customerBudi.id,
        orderId: ord1.id,
        rating: 5,
        komentar:
          "Kopi Kenangan Mantan diterima masih sangat dingin dan es tidak mencair. Label nama di cup jelas sehingga langsung ketemu di konter.",
        balasanAdmin:
          "Terima kasih Pak Budi. Kami selalu menjaga ketepatan waktu penitipan agar rasa kopi tetap segar.",
        status: "TAMPIL",
      },
      {
        productId: prodCaramel.id,
        userId: customerArif.id,
        orderId: ord5.id,
        rating: 5,
        komentar:
          "Sangat terbantu tidak perlu antre panjang saat jam makan siang. Caramel Macchiato sesuai catatan pesanan.",
        status: "TAMPIL",
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: customerBudi.id,
        tipe: "ORDER_DITITIPKAN_KE_OUTLET",
        judul: "Pesanan Dititipkan ke Outlet",
        isi: "Pesanan JTK.20261129.1002 atas nama Budi Santoso telah dititipkan ke Fore Coffee Senopati, Jakarta Selatan.",
        kanal: "IN_APP",
        orderNumber: "JTK.20261129.1002",
      },
      {
        userId: customerBudi.id,
        tipe: "ORDER_CREATED",
        judul: "Menunggu Pembayaran",
        isi: "Pesanan JTK.20261202.1003 menunggu pembayaran Anda sebelum kuota berakhir.",
        kanal: "IN_APP",
        orderNumber: "JTK.20261202.1003",
      },
      {
        userId: superAdmin.id,
        tipe: "LOW_STOCK",
        judul: "Kuota Menipis pada 4 Varian",
        isi: "Matcha Espresso Oat Milk tersisa 2 cup, Butterscotch Oat Milk tersisa 3 cup, Kopi Kenangan 1 Liter tersisa 4 botol, dan Caramel Macchiato Grande tersisa 4 cup.",
        kanal: "IN_APP",
      },
      {
        userId: superAdmin.id,
        tipe: "NEW_COMPLAINT",
        judul: "Komplain Baru Memerlukan Tinjauan",
        isi: "Pelanggan Siti Rahmawati mengajukan komplain untuk pesanan JTK.20261130.1006.",
        kanal: "IN_APP",
        orderNumber: "JTK.20261130.1006",
      },
    ],
  });

  console.log("Pengisian data katalog kopi kafe selesai.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
