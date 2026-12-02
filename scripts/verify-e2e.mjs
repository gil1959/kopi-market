const BASE = "http://localhost:3000";

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`GAGAL VERIFIKASI: ${msg}`);
  }
}

async function fetchWithCookies(url, options = {}, jar = new Map()) {
  const cookieHeader = Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
  const headers = {
    ...(options.headers || {}),
    ...(cookieHeader ? { cookie: cookieHeader } : {}),
  };
  const res = await fetch(`${BASE}${url}`, { ...options, headers });
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const sc of setCookies) {
    const [pair] = sc.split(";");
    const eq = pair.indexOf("=");
    if (eq > 0) {
      const name = pair.slice(0, eq).trim();
      const val = pair.slice(eq + 1).trim();
      if (!val) jar.delete(name);
      else jar.set(name, val);
    }
  }
  return res;
}

async function run() {
  console.log("1. Memeriksa rute halaman SSR dan aset foto produk...");
  const pages = [
    "/",
    "/katalog",
    "/produk/kopi_kenangan_mantan",
    "/keranjang",
    "/checkout",
    "/pesanan",
    "/akun",
    "/masuk",
    "/daftar",
    "/lupa-sandi",
    "/admin/masuk",
    "/admin",
    "/admin/produk",
    "/admin/pesanan",
    "/admin/voucher",
    "/admin/ulasan",
    "/admin/pengguna",
    "/admin/laporan",
    "/admin/pengaturan",
  ];

  for (const p of pages) {
    const res = await fetch(`${BASE}${p}`);
    assert(res.status === 200, `Halaman ${p} mengembalikan status ${res.status}`);
    const html = await res.text();
    assert(!/\p{Extended_Pictographic}/u.test(html), `Ditemukan emoji pada HTML ${p}`);
  }
  console.log(`   OK: Seluruh ${pages.length} halaman mengembalikan HTTP 200 tanpa emoji.`);

  const images = [
    "/images/hero-cafe-drinks.jpg",
    "/images/cafe-kenangan-mantan.jpg",
    "/images/cafe-butterscotch-fore.jpg",
    "/images/cafe-aren-tomoro.jpg",
    "/images/cafe-tuku-tetangga.jpg",
    "/images/cafe-caramel-macchiato.jpg",
    "/images/cafe-janji-jiwa-aren.jpg",
    "/images/cafe-matcha-espresso.jpg",
    "/images/cafe-spanish-latte.jpg",
  ];
  for (const img of images) {
    const res = await fetch(`${BASE}${img}`);
    const buf = await res.arrayBuffer();
    assert(res.status === 200 && buf.byteLength > 10000, `Gambar ${img} tidak valid`);
  }
  console.log(`   OK: Seluruh ${images.length} foto kopi kafe tersedia dan valid.`);

  console.log("2. Menguji alur Pelanggan Demo: Login -> Tambah Keranjang -> Validasi Format Pemesanan -> Checkout + Voucher -> Pembayaran Dummy...");
  const customerJar = new Map();
  let res = await fetchWithCookies(
    "/api/auth/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demoEmail: "budi@contoh.id" }),
    },
    customerJar
  );
  assert(res.status === 200, "Login demo pelanggan gagal");

  // Ambil varian pertama dari produk Kopi Kenangan Mantan
  res = await fetchWithCookies("/api/products/kopi_kenangan_mantan", {}, customerJar);
  const prodData = await res.json();
  const variant = prodData.product.variants[0];
  assert(variant && variant.availableStok > 0, "Varian Kopi Kenangan Mantan tidak tersedia");

  // Tambah ke keranjang
  res = await fetchWithCookies(
    "/api/cart",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variantId: variant.id,
        qty: 2,
        namaPemesan: "Budi Santoso",
        outletTujuan: "Kopi Kenangan Grand Indonesia, Jakarta Pusat",
        catatanPesanan: "Kopi Kenangan Mantan Regular Dingin 2 cup sedikit es",
      }),
    },
    customerJar
  );
  assert(res.status === 200 || res.status === 201, "Gagal menambah ke keranjang");

  // Uji validasi Format Pemesanan kosong (harus ditolak 400 sesuai PRD 6.8!)
  res = await fetchWithCookies(
    "/api/checkout",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        namaPemesan: "",
        outletTujuan: "",
        catatanPesanan: "",
      }),
    },
    customerJar
  );
  assert(res.status === 400, "Checkout dengan Format Pemesanan kosong harus ditolak");

  // Checkout valid dengan voucher KOPIBARU
  res = await fetchWithCookies(
    "/api/checkout",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        namaPemesan: "Budi Santoso",
        outletTujuan: "Outlet Kemang Raya, Jakarta Selatan",
        catatanPesanan: "Arabika Gayo 250g Biji Utuh 2 bungkus segar",
        voucherCode: "KOPIBARU",
      }),
    },
    customerJar
  );
  const checkoutData = await res.json();
  assert(res.status === 201 && checkoutData.order?.orderNumber, `Checkout gagal: ${checkoutData.error}`);
  const orderNumber = checkoutData.order.orderNumber;
  assert(checkoutData.order.diskon > 0, "Diskon voucher KOPIBARU tidak diterapkan");
  console.log(`   OK: Pesanan ${orderNumber} tercipta dengan diskon Rp ${checkoutData.order.diskon}.`);

  // Simulasikan pembayaran dummy berhasil
  res = await fetchWithCookies(
    "/api/payments",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "simulate_paid",
        orderNumber,
        metode: "QRIS",
      }),
    },
    customerJar
  );
  const payData = await res.json();
  assert(res.status === 200 && payData.order?.status === "PEMBAYARAN_DIKONFIRMASI", "Simulasi pembayaran gagal");
  console.log(`   OK: Pembayaran dummy QRIS terkonfirmasi otomatis.`);

  console.log("3. Menguji alur Admin Demo: Login Super Admin -> Dashboard -> Proses hingga Dititipkan ke Outlet -> Laporan...");
  const adminJar = new Map();
  res = await fetchWithCookies(
    "/api/auth/admin-login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demoAdminEmail: "owner@titipkopi.id" }),
    },
    adminJar
  );
  assert(res.status === 200, "Login demo admin gagal");

  res = await fetchWithCookies("/api/admin/dashboard?range=semua", {}, adminJar);
  const dash = await res.json();
  assert(res.status === 200 && dash.summary.totalSales > 0 && dash.lowStockVariants.length > 0, "Dashboard admin gagal");
  console.log(`   OK: Dashboard Admin memuat penjualan Rp ${dash.summary.totalSales} dan ${dash.lowStockVariants.length} peringatan stok menipis.`);

  // Transisi status: PEMBAYARAN_DIKONFIRMASI -> DIPROSES -> DIKEMAS -> DITITIPKAN_KE_OUTLET
  for (const nextStatus of ["DIPROSES", "DIKEMAS", "DITITIPKAN_KE_OUTLET"]) {
    res = await fetchWithCookies(
      `/api/orders/${orderNumber}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          keterangan: `Pembaruan uji verifikasi menuju ${nextStatus}`,
        }),
      },
      adminJar
    );
    assert(res.status === 200, `Transisi status ke ${nextStatus} gagal`);
  }

  // Admin koreksi Format Pemesanan dan cek audit OrderFormatLog
  res = await fetchWithCookies(
    `/api/orders/${orderNumber}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_format",
        namaPemesan: "Budi Santoso",
        outletTujuan: "Outlet Senopati, Jakarta Selatan",
        catatanPesanan: "Arabika Gayo 250g Biji Utuh 2 bungkus (pindah outlet)",
        alasan: "Permintaan perubahan outlet oleh pelanggan",
      }),
    },
    adminJar
  );
  assert(res.status === 200, "Koreksi Format Pemesanan oleh admin gagal");

  res = await fetchWithCookies(`/api/orders/${orderNumber}`, {}, adminJar);
  const ordDetail = await res.json();
  assert(ordDetail.order.status === "DITITIPKAN_KE_OUTLET", "Status akhir tidak sesuai");
  assert(ordDetail.order.formatLogs.length === 1, "OrderFormatLog tidak tercatat");
  console.log(`   OK: Pesanan ${orderNumber} berhasil melewati status hingga DITITIPKAN_KE_OUTLET dan log koreksi format tercatat.`);

  // Cek 4 laporan admin
  for (const repType of ["penjualan", "stok", "pembayaran", "pelanggan"]) {
    res = await fetchWithCookies(`/api/admin/reports?type=${repType}`, {}, adminJar);
    assert(res.status === 200, `Laporan ${repType} gagal dimuat`);
  }
  console.log("   OK: Seluruh 4 modul laporan admin berfungsi penuh.");

  console.log("\nSEMUA VERIFIKASI UJUNG KE UJUNG LULUS 100%.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
