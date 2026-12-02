# Product Requirements Document (PRD)

# Website Jasa Titip Beli Kopi

**Versi:** 1.0 **Tipe Produk:** Website e-commerce single-seller (hanya Admin yang menjual/mengelola produk kopi)

---

## 1. Latar Belakang

Website ini dibangun untuk melayani jasa titip beli/jual produk kopi (biji kopi, kopi bubuk, kopi kemasan, merchandise terkait kopi, dll). Berbeda dengan marketplace multi-penjual, seluruh produk pada platform ini hanya dikelola dan dijual oleh satu pihak, yaitu Admin/Owner. Pelanggan hanya berperan sebagai pembeli yang melakukan pemesanan, pembayaran, dan pelacakan status pesanan.

Secara fungsional, sistem ini harus memiliki kelengkapan fitur setara platform e-commerce pada umumnya (manajemen produk, keranjang, checkout, pembayaran, manajemen pesanan, dashboard admin, laporan), namun dikhususkan untuk kategori produk kopi.

## 2. Tujuan Produk

1. Menyediakan sistem penjualan online yang memungkinkan Admin mengelola seluruh produk kopi (tambah, ubah, hapus, atur stok, kategori, harga, varian).
2. Menyediakan alur pemesanan dan pembayaran yang lengkap bagi pelanggan.
3. Menyediakan dashboard admin untuk memonitor dan mengelola seluruh transaksi, status pesanan, stok, dan laporan penjualan.
4. Menjamin status pemesanan terdokumentasi secara lengkap dari pesanan dibuat hingga selesai/batal.
5. Mendukung integrasi pembayaran (payment gateway) dengan pencatatan transaksi yang akurat.

## 3. Ruang Lingkup

### 3.1 Termasuk dalam ruang lingkup

- Modul autentikasi & manajemen akun (Admin & Pelanggan)
- Modul manajemen produk & kategori (CRUD penuh oleh Admin)
- Modul manajemen stok/inventori
- Modul katalog produk untuk pelanggan (listing, pencarian, filter, detail produk)
- Modul keranjang belanja (cart)
- Modul checkout dengan format pemesanan (Nama, Outlet, Detail Pesanan)
- Modul pembayaran (payment page, integrasi payment gateway, pencatatan status pembayaran)
- Modul manajemen pesanan (order management) dengan status lengkap
- Modul format pemesanan (pengganti sistem pengiriman/resi, memuat Nama, Outlet, dan Detail Pesanan)
- Modul dashboard admin (ringkasan, statistik, grafik/chart penjualan)
- Modul laporan (laporan penjualan, laporan stok, laporan pendapatan)
- Modul notifikasi (email/in-app) untuk perubahan status pesanan
- Modul ulasan & rating produk
- Modul voucher/diskon (opsional namun direkomendasikan)
- Modul manajemen pengguna/pelanggan oleh admin
- Modul pengaturan sistem (biaya layanan titip, metode pembayaran aktif, dll)

### 3.2 Di luar ruang lingkup PRD ini

- Desain UI/UX dan tampilan visual (wireframe, mockup, styling) — PRD ini hanya membahas sistem, alur data, dan fungsi, bukan tampilan.
- Aplikasi mobile native (hanya web).
- Fitur multi-vendor/marketplace (karena hanya 1 penjual yaitu Admin).

## 4. Definisi & Istilah

| Istilah | Keterangan |
| --- | --- |
| Admin | Pengguna dengan hak penuh mengelola produk, pesanan, pengguna, dan pengaturan sistem. Berperan sebagai satu-satunya penjual. |
| Pelanggan/Customer | Pengguna yang melakukan registrasi, berbelanja, dan melakukan pemesanan. |
| Jasa Titip | Model bisnis di mana Admin membeli/menyediakan kopi atas nama pelanggan atau menjual stok kopi miliknya sendiri. |
| Order/Pesanan | Satu transaksi pembelian yang dibuat pelanggan, berisi satu atau lebih produk. |
| SKU | Kode unik identifikasi varian produk. |
| Payment Gateway | Pihak ketiga penyedia layanan pembayaran (mis. transfer bank, e-wallet, QRIS, kartu kredit). |

## 5. Peran Pengguna (User Roles)

### 5.1 Admin (Super Admin / Owner)

- Login dengan kredensial khusus admin.
- Akses penuh ke seluruh modul: produk, kategori, stok, pesanan, pembayaran, pengguna, laporan, pengaturan.
- Dapat memiliki sub-role, misalnya:
- **Admin Produk**: hanya kelola produk & stok.
- **Admin Pesanan**: hanya kelola pesanan & pengiriman.
- **Super Admin**: akses semua modul termasuk manajemen admin lain dan pengaturan sistem.
- (Sub-role bersifat opsional, tergantung kebutuhan skala bisnis; minimal harus ada 1 role Super Admin).

### 5.2 Pelanggan (Customer)

- Registrasi/login (email, nomor HP, atau akun Google).
- Melihat katalog produk, menambah ke keranjang, checkout, membayar.
- Melihat riwayat pesanan & status pesanan.
- Memberi ulasan & rating produk yang sudah diterima.
- Mengelola profil & alamat pengiriman.

### 5.3 Guest (Tamu/belum login)

- Dapat melihat katalog produk dan detail produk.
- Wajib login/registrasi saat melakukan checkout.

## 6. Daftar Modul & Fitur Fungsional

### 6.1 Modul Autentikasi & Akun

- Registrasi akun pelanggan (email/No. HP + password, verifikasi OTP/email).
- Login/logout, lupa password (reset via email/OTP).
- Login khusus admin (terpisah dari login pelanggan, dengan proteksi tambahan seperti 2FA opsional).
- Manajemen sesi (session/token expiry, auto logout).
- Manajemen profil pelanggan (nama, email, no. HP, foto, alamat tersimpan — multiple address).

### 6.2 Modul Manajemen Produk (CRUD) — Admin

- **Create**: tambah produk baru dengan atribut: nama produk, SKU, kategori, deskripsi, harga, satuan (gram/kg/pcs), stok awal, status aktif/nonaktif, gambar (metadata saja, bukan desain tampilan), varian produk (misal: jenis biji, tingkat roasting, ukuran kemasan: 100g/250g/500g/1kg).
- **Read**: lihat daftar seluruh produk dengan filter (kategori, status stok, status aktif), pencarian berdasarkan nama/SKU.
- **Update**: edit seluruh atribut produk, termasuk update massal (bulk update harga/stok via import).
- **Delete**: hapus produk (soft delete — produk tidak hilang permanen agar riwayat pesanan lama tetap valid; produk yang sudah pernah dipesan tidak boleh di-hard-delete).
- **Manajemen Varian**: tiap varian memiliki SKU, harga, dan stok sendiri.
- **Manajemen Stok**:
- Update stok manual.
- Riwayat/log perubahan stok (stock history: alasan perubahan — restock, penjualan, retur, penyesuaian).
- Notifikasi stok menipis (low stock alert) dengan threshold yang bisa diatur admin.
- Penguncian stok sementara saat ada pesanan pending (stock reservation) agar tidak oversell.
- **Manajemen Kategori**: CRUD kategori & sub-kategori produk (misal: Kopi Arabika, Kopi Robusta, Kopi Kemasan, Peralatan Seduh, dll).
- **Manajemen Harga Khusus**: harga coret/diskon per produk, harga grosir (tiered pricing berdasarkan kuantitas) — opsional.

### 6.3 Modul Katalog Produk — Pelanggan

- Daftar/list seluruh produk aktif dengan:
- Filter: kategori, rentang harga, status stok (tersedia/habis), rating.
- Sorting: terlaris, termurah-termahal, terbaru, rating tertinggi.
- Pencarian (search by nama produk/kategori).
- Paginasi/infinite scroll data produk.
- Halaman detail produk: deskripsi, varian yang tersedia, harga per varian, stok tersedia, ulasan pelanggan lain, serta form input format pemesanan (**Nama, Outlet, Detail Pesanan dengan ukuran jelas**) yang dapat diisi langsung di sini sebelum menambahkan ke keranjang, atau dilengkapi nanti saat checkout.
- Produk terkait/rekomendasi (berdasarkan kategori yang sama).

### 6.4 Modul Keranjang Belanja (Cart)

- Tambah/hapus/update quantity produk dalam keranjang.
- Validasi stok real-time saat produk ditambahkan ke keranjang (cegah quantity melebihi stok).
- Simpan keranjang per akun (persist di database agar tidak hilang saat logout).
- Kalkulasi otomatis: subtotal dan diskon (jika ada kode voucher).
- Setiap item keranjang dapat menyimpan format pemesanan (Nama, Outlet, Detail Pesanan) secara terpisah, apabila pelanggan ingin mengisinya per item saat itu juga.

### 6.5 Modul Checkout

- Isi/lengkapi **format pemesanan** untuk setiap item (jika belum diisi di halaman detail produk): **Nama Pemesan**, **Outlet Tujuan**, dan **Detail Pesanan** dengan ukuran yang jelas.
- Sistem **wajib memvalidasi** ketiga data format pemesanan terisi lengkap sebelum pesanan dapat dilanjutkan ke pembayaran — mencegah kesalahan orderan.
- Input/terapkan kode voucher/diskon (jika ada).
- Ringkasan pesanan sebelum konfirmasi (subtotal produk, biaya layanan titip (jika berlaku), total pembayaran).
- Setelah konfirmasi checkout, sistem membuat record **Order** baru dengan status awal **"Menunggu Pembayaran"** dan melakukan reservasi stok.

### 6.6 Modul Pembayaran (Payment)

- Halaman pembayaran (payment page) menampilkan:
- Detail order yang harus dibayar (nomor order, total tagihan, batas waktu pembayaran).
- Pilihan metode pembayaran: Transfer Bank (Virtual Account), E-Wallet (OVO/DANA/GoPay/ShopeePay), QRIS, Kartu Kredit/Debit — melalui integrasi payment gateway (mis. Midtrans/Xendit/DOKU).
- Sistem menerima callback/webhook dari payment gateway untuk update status pembayaran otomatis (real-time).
- Jika pembayaran tidak dilakukan dalam batas waktu tertentu (misal 24 jam), order otomatis dibatalkan (expired) dan stok yang direservasi dilepas kembali.
- Pencatatan seluruh transaksi pembayaran (payment log): ID transaksi, metode, jumlah, waktu, status, referensi dari payment gateway.
- Mendukung pembayaran ulang (retry payment) jika transaksi gagal/expired tapi order belum dibatalkan admin.
- Mendukung pencatatan pembayaran manual oleh admin (untuk kasus transfer manual/konfirmasi manual) sebagai fallback.
- Refund: admin dapat memproses pengembalian dana (status refund: diproses, selesai, gagal) untuk order yang dibatalkan/retur.

### 6.7 Modul Manajemen Pesanan (Order Management) — Admin

- Daftar seluruh pesanan dengan filter: status, tanggal, metode pembayaran, pelanggan.
- Detail pesanan: data format pemesanan (Nama, Outlet, Detail Pesanan), item dipesan, riwayat perubahan status (audit trail/timeline), catatan internal admin.
- Admin dapat mengubah status pesanan secara manual sesuai alur bisnis (lihat 6.7.1).
- Admin dapat membatalkan pesanan dengan alasan (reason) yang tercatat.
- Admin dapat menandai pesanan sebagai **"Dititipkan ke Outlet"** setelah memastikan kesesuaian data format pemesanan (Nama, Outlet, Detail Pesanan).
- Cetak invoice pesanan (data saja, bukan desain cetak).
- Export data pesanan (CSV/Excel) untuk kebutuhan laporan eksternal.

#### 6.7.1 Status Pemesanan (Order Status Flow) — Lengkap

1. **Menunggu Pembayaran** (Pending Payment) — order baru dibuat, menunggu pelanggan membayar.
2. **Pembayaran Dikonfirmasi** (Paid) — pembayaran berhasil, baik otomatis via gateway maupun konfirmasi manual admin.
3. **Diproses** (Processing) — admin mulai menyiapkan/membelikan produk (sesuai konsep titip beli).
4. **Dikemas** (Packed) — produk sudah disiapkan dan dikemas, siap dititipkan.
5. **Dititipkan ke Outlet** (Delivered to Outlet) — pesanan diserahkan/dititipkan sesuai Outlet Tujuan yang tercantum pada format pemesanan pelanggan.
6. **Diterima/Selesai** (Completed) — pelanggan/outlet mengonfirmasi pesanan telah diterima, atau status otomatis "selesai" setelah periode tertentu tanpa komplain.
7. **Dibatalkan** (Cancelled) — dibatalkan oleh pelanggan (sebelum diproses) atau oleh admin (stok habis, data format pemesanan tidak valid, dll), dengan alasan tercatat.
8. **Kedaluwarsa** (Expired) — status otomatis jika pelanggan tidak membayar dalam batas waktu.
9. **Retur/Komplain** (Return/Dispute) — pelanggan mengajukan retur/komplain setelah pesanan diterima (misal: barang rusak/tidak sesuai pesanan).
10. **Refund Diproses** (Refund in Progress) — status turunan dari Dibatalkan/Retur ketika admin memproses pengembalian dana.
11. **Refund Selesai** (Refunded) — dana telah dikembalikan ke pelanggan.

**Aturan transisi status:**

- Transisi status mengikuti alur linear di atas, namun sistem harus mencatat setiap perubahan status beserta waktu dan aktor (admin/sistem) yang melakukannya (status history/log) untuk keperluan audit.
- Status **Dibatalkan**, **Kedaluwarsa**, dan **Retur/Komplain** dapat terjadi sebagai percabangan dari status manapun sebelum "Selesai" (kecuali Retur yang hanya bisa terjadi setelah "Diterima/Selesai").
- Setiap perubahan status memicu notifikasi otomatis ke pelanggan (email/in-app).
- Pembatalan pesanan yang sudah dibayar wajib memicu alur refund.

### 6.8 Modul Format Pemesanan (Pengganti Modul Pengiriman/Resi)

Karena model bisnis jasa titip ini tidak menggunakan ekspedisi/resi formal, pengiriman digantikan oleh pencatatan **format pemesanan wajib** yang memuat tiga informasi inti guna mencegah kesalahan pemrosesan ("kesalahan orderan"):

1. **Nama Pemesan** — nama jelas pemesan/penerima.
2. **Outlet Tujuan** — nama outlet/lokasi tujuan dengan jelas (tempat pesanan akan dititipkan/diambil).
3. **Detail Pesanan** — rincian pesanan dengan ukuran/varian yang jelas (misal: "Kopi Arabika 250g, Giling Halus").

**Aturan fungsional:**

- Field format pemesanan dapat diisi pelanggan pada dua titik: (a) di halaman detail produk saat menambahkan produk ke keranjang, atau (b) pada tahap checkout sebelum konfirmasi pesanan.
- Sistem **wajib memvalidasi** ketiga field (Nama, Outlet, Detail Pesanan) terisi lengkap sebelum Order dapat dibuat — jika ada field kosong, sistem menolak proses checkout dan menampilkan pesan kesalahan.
- Data format pemesanan tersimpan sebagai bagian dari data Order (dan/atau per item pada CartItem/OrderItem jika pelanggan ingin outlet tujuan berbeda per item).
- Admin dapat melihat & mengedit data format pemesanan ini pada halaman Manajemen Pesanan apabila pelanggan melakukan kesalahan input (dengan log perubahan tercatat).
- Tidak ada integrasi ekspedisi, nomor resi, atau tracking pengiriman pada sistem ini; status "Dikirim" digantikan sepenuhnya oleh status **"Dititipkan ke Outlet"**.

### 6.9 Modul Dashboard Admin

- Ringkasan statistik: total penjualan (harian/mingguan/bulanan/custom range), jumlah pesanan per status, produk terlaris, pelanggan baru, stok menipis.
- **Chart/grafik** (sebagai representasi data, bukan desain visual): tren penjualan dari waktu ke waktu, perbandingan pendapatan per kategori produk, grafik status pesanan (proporsi masing-masing status).
- Notifikasi/alert di dashboard: pesanan baru masuk, stok menipis, pembayaran gagal, komplain/retur baru.

### 6.10 Modul Laporan

- Laporan penjualan (per periode, per produk, per kategori).
- Laporan stok (mutasi stok masuk/keluar).
- Laporan pendapatan & rekonsiliasi pembayaran (total transaksi sukses, gagal, refund).
- Laporan pelanggan (pelanggan paling aktif/loyal, nilai transaksi tertinggi).
- Semua laporan dapat difilter berdasarkan rentang tanggal dan diekspor (CSV/Excel/PDF data).

### 6.11 Modul Ulasan & Rating

- Pelanggan dapat memberi rating (1-5) dan ulasan teks pada produk yang statusnya sudah "Selesai".
- Admin dapat merespon/membalas ulasan.
- Admin dapat menyembunyikan/menghapus ulasan yang melanggar ketentuan (moderasi).
- Rata-rata rating produk dihitung otomatis dan ditampilkan di katalog/detail produk.

### 6.12 Modul Voucher/Diskon (Opsional)

- Admin membuat kode voucher: jenis (persentase/nominal tetap), minimum pembelian, kuota penggunaan, masa berlaku, berlaku untuk produk/kategori tertentu atau semua produk.
- Validasi otomatis saat pelanggan menerapkan kode voucher di checkout.
- Laporan penggunaan voucher.

### 6.13 Modul Manajemen Pengguna/Pelanggan — Admin

- Daftar seluruh pelanggan terdaftar, dengan riwayat transaksi masing-masing.
- Admin dapat menonaktifkan/blokir akun pelanggan (misal karena penyalahgunaan).
- Admin dapat mengelola akun admin lain (tambah/hapus admin, atur sub-role & hak akses) — khusus Super Admin.

### 6.14 Modul Pengaturan Sistem

- Pengaturan metode pembayaran aktif (mengaktifkan/menonaktifkan channel pembayaran tertentu).
- Pengaturan biaya layanan titip beli (fixed fee/persentase dari nilai pesanan).
- Pengaturan batas waktu pembayaran (payment expiry duration).
- Pengaturan validasi format pemesanan (menentukan field wajib: Nama, Outlet, Detail Pesanan).
- Pengaturan notifikasi (template email/in-app untuk tiap event: order baru, pembayaran sukses, status berubah, dll).

### 6.15 Modul Notifikasi

- Notifikasi ke pelanggan: status pesanan berubah, pembayaran berhasil/gagal, pesanan akan kedaluwarsa, promo/voucher baru.
- Notifikasi ke admin: pesanan baru masuk, pembayaran diterima, stok menipis, ada komplain/retur baru.
- Kanal notifikasi: email dan/atau in-app notification (sistem mencatat log notifikasi terkirim).

## 7. Alur Sistem Utama (System Flow)

### 7.1 Alur Pemesanan hingga Selesai

1. Pelanggan menjelajahi katalog produk → menambahkan produk ke keranjang.
2. Pelanggan checkout → mengisi/melengkapi format pemesanan (Nama, Outlet, Detail Pesanan) → sistem membuat Order (status: Menunggu Pembayaran) → stok direservasi.
3. Pelanggan diarahkan ke payment page → memilih metode pembayaran → sistem generate transaksi ke payment gateway.
4. Payment gateway mengirim callback status pembayaran ke sistem.
5. Jika sukses → status Order berubah menjadi Pembayaran Dikonfirmasi → notifikasi ke admin & pelanggan.
6. Jika gagal/expired → status Order menjadi Kedaluwarsa → stok reservasi dilepas.
7. Admin memproses pesanan (Diproses → Dikemas → Dititipkan ke Outlet) sesuai format pemesanan (Nama, Outlet, Detail Pesanan) yang diinput pelanggan.
8. Pesanan diserahkan di outlet tujuan → status menjadi Diterima/Selesai (konfirmasi manual pelanggan/admin atau otomatis via timeout).
9. Pelanggan dapat memberi ulasan & rating.
10. Jika ada masalah → pelanggan mengajukan Retur/Komplain → admin tinjau → lanjut ke Refund jika disetujui.

### 7.2 Alur Manajemen Stok

1. Admin input stok awal saat membuat produk.
2. Setiap checkout yang berhasil membuat Order akan mereservasi stok (mengurangi stok tersedia tapi belum dianggap terjual permanen).
3. Saat status Order menjadi Dibatalkan/Kedaluwarsa → stok reservasi dikembalikan.
4. Saat status Order menjadi Pembayaran Dikonfirmasi → stok reservasi dikonfirmasi menjadi stok terjual (permanen berkurang).
5. Admin dapat melakukan penyesuaian stok manual (restock, koreksi) yang selalu tercatat di log riwayat stok.

## 8. Entitas Data Utama (Data Model — Ringkasan)

| Entitas | Atribut Kunci |
| --- | --- |
| User | id, nama, email, no\_hp, password\_hash, role (admin/customer), status (aktif/blokir), created\_at |
| Category | id, nama, parent\_id (untuk sub-kategori), status |
| Product | id, nama, sku, category\_id, deskripsi, status (aktif/nonaktif), created\_by (admin) |
| ProductVariant | id, product\_id, nama\_varian (mis. 250g), harga, stok |
| StockHistory | id, variant\_id, jenis\_perubahan (masuk/keluar/koreksi), jumlah, alasan, waktu, admin\_id |
| Cart | id, user\_id |
| CartItem | id, cart\_id, variant\_id, qty, nama\_pemesan (opsional), outlet\_tujuan (opsional), catatan\_pesanan (opsional) |
| Order | id, order\_number, user\_id, nama\_pemesan, outlet\_tujuan, catatan\_pesanan, status, subtotal, biaya\_layanan, diskon, total, created\_at |
| OrderItem | id, order\_id, variant\_id, qty, harga\_satuan, subtotal |
| OrderStatusHistory | id, order\_id, status, keterangan, actor (admin/system), waktu |
| Payment | id, order\_id, metode, gateway\_ref\_id, jumlah, status, waktu |
| Review | id, product\_id, user\_id, order\_id, rating, komentar, status (tampil/sembunyi) |
| Voucher | id, kode, jenis\_diskon, nilai, min\_pembelian, kuota, berlaku\_dari, berlaku\_sampai |
| Notification | id, user\_id, tipe, isi, status\_baca, created\_at |

## 9. Kebutuhan Non-Fungsional

1. **Keamanan**:

- Password di-hash (bcrypt/argon2).
- Validasi & sanitasi input untuk mencegah SQL Injection/XSS.
- Proteksi endpoint admin dengan role-based access control (RBAC).
- Transaksi pembayaran melalui jalur HTTPS dan verifikasi signature webhook payment gateway.

2. **Skalabilitas**: sistem mampu menangani peningkatan jumlah produk & transaksi tanpa degradasi performa signifikan (gunakan indexing database pada kolom pencarian/filter).
3. **Reliabilitas**: mekanisme retry untuk callback payment gateway yang gagal diterima; logging seluruh transaksi penting.
4. **Auditability**: seluruh perubahan status pesanan, stok, dan data produk tercatat dengan jejak waktu dan aktor (audit log).
5. **Ketersediaan Data**: backup database berkala.
6. **Konsistensi Data**: operasi yang melibatkan stok & pembayaran menggunakan transaksi database (atomic transaction) untuk mencegah data tidak konsisten (misal: stok minus, double payment).

## 10. Integrasi Pihak Ketiga

1. **Payment Gateway** (mis. Midtrans/Xendit/DOKU) — untuk pemrosesan pembayaran & callback status.
2. **Email/SMS/WhatsApp Gateway** — untuk pengiriman notifikasi (termasuk notifikasi status "Dititipkan ke Outlet").

## 11. Metrik Keberhasilan (Success Metrics)

- Tingkat keberhasilan transaksi pembayaran (payment success rate).
- Waktu rata-rata proses pesanan dari "Pembayaran Dikonfirmasi" hingga "Dititipkan ke Outlet".
- Jumlah pesanan yang Kedaluwarsa/Dibatalkan (indikator UX checkout & pembayaran).
- Tingkat kesalahan data format pemesanan (Nama/Outlet/Detail Pesanan tidak lengkap atau salah) sebagai indikator efektivitas validasi sistem.
- Rating rata-rata produk & tingkat retur/komplain.
- Akurasi stok (selisih antara stok sistem vs stok fisik).

## 12. Daftar Halaman Sistem (Fungsional, Bukan Desain)

| Halaman | Fungsi Utama |
| --- | --- |
| List Produk (Katalog) | Menampilkan seluruh produk aktif, filter, sorting, pencarian |
| Detail Produk | Informasi lengkap produk, varian, stok, ulasan, serta form input format pemesanan (Nama, Outlet, Detail Pesanan) |
| Keranjang | Kelola item yang akan dibeli, termasuk format pemesanan per item |
| Checkout | Melengkapi format pemesanan (Nama, Outlet, Detail Pesanan), voucher, ringkasan pesanan |
| Payment Page | Pilih metode bayar, tampilkan status pembayaran real-time |
| Riwayat Pesanan (Pelanggan) | Daftar & detail status pesanan milik pelanggan |
| Dashboard Admin | Statistik, chart penjualan, notifikasi penting |
| Manajemen Produk (Admin) | CRUD produk, varian, kategori, stok |
| Manajemen Pesanan (Admin) | Kelola & ubah status pesanan, lihat/edit data format pemesanan |
| Manajemen Pengguna (Admin) | Kelola data pelanggan & admin |
| Manajemen Voucher (Admin) | CRUD voucher diskon |
| Laporan (Admin) | Laporan penjualan, stok, pendapatan |
| Pengaturan Sistem (Admin) | Konfigurasi pembayaran, biaya layanan titip |

---

*Catatan: Dokumen ini berfokus sepenuhnya pada sistem, fungsi, alur data, dan logika bisnis. Tidak mencakup spesifikasi desain visual/UI/UX, wireframe, atau tata letak tampilan — hal tersebut akan dibahas dalam dokumen terpisah (UI/UX Design Spec).*
