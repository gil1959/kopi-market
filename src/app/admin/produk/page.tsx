"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { formatRupiah, formatWaktuLengkap } from "@/lib/format";

const PHOTO_PRESETS = [
  { label: "Kopi Kenangan Mantan", path: "/images/cafe-kenangan-mantan.jpg" },
  { label: "Butterscotch Sea Salt Fore", path: "/images/cafe-butterscotch-fore.jpg" },
  { label: "Tomoro Aren Latte", path: "/images/cafe-aren-tomoro.jpg" },
  { label: "Es Kopi Susu Tetangga Tuku", path: "/images/cafe-tuku-tetangga.jpg" },
  { label: "Caramel Macchiato Starbucks", path: "/images/cafe-caramel-macchiato.jpg" },
  { label: "Es Kopi Susu Janji Jiwa", path: "/images/cafe-janji-jiwa-aren.jpg" },
  { label: "Matcha Espresso Fusion", path: "/images/cafe-matcha-espresso.jpg" },
  { label: "Spanish Latte Kenangan", path: "/images/cafe-spanish-latte.jpg" },
];

interface AdminCategory {
  id: string;
  nama: string;
  slug: string;
  parentId: string | null;
  status: string;
  parent?: { nama: string } | null;
}

interface AdminVariant {
  id: string;
  namaVarian: string;
  sku: string;
  harga: number;
  hargaCoret: number | null;
  stok: number;
  reservedStok: number;
  lowStockThreshold: number;
}

interface AdminProduct {
  id: string;
  nama: string;
  sku: string;
  categoryId: string;
  deskripsi: string;
  satuan: string;
  gambar: string;
  status: string;
  isNew: boolean;
  isFeatured: boolean;
  category: { nama: string };
  variants: AdminVariant[];
}

interface StockLogRow {
  id: string;
  jenisPerubahan: string;
  jumlah: number;
  alasan: string;
  waktu: string;
  variant: { namaVarian: string; sku: string; product: { nama: string } };
  admin?: { nama: string } | null;
}

export default function AdminProdukPage() {
  const [tab, setTab] = useState<"produk" | "stok" | "kategori">("produk");
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [stockLogs, setStockLogs] = useState<StockLogRow[]>([]);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [formProd, setFormProd] = useState({
    nama: "",
    sku: "",
    categoryId: "",
    deskripsi: "",
    satuan: "gram",
    gambar: "/images/cafe-kenangan-mantan.jpg",
    isNew: true,
    isFeatured: false,
    namaVarian: "Regular Dingin Es Normal",
    skuVarian: "",
    harga: 25000,
    hargaCoret: "",
    stok: 25,
    lowStockThreshold: 5,
  });

  const [stockForm, setStockForm] = useState({
    variantId: "",
    jenisPerubahan: "MASUK",
    jumlah: 10,
    alasan: "Restock pengadaan terbaru",
  });
  const [csvText, setCsvText] = useState("SKU,HARGA,STOK\nKFK.KKN.MNT.REG,22000,35");
  const [catForm, setCatForm] = useState({ nama: "", parentId: "" });

  const loadAll = useCallback(async () => {
    const [pRes, cRes, sRes] = await Promise.all([
      fetch(`/api/products?admin=1&pageSize=50&search=${encodeURIComponent(search)}`, {
        cache: "no-store",
      }),
      fetch("/api/categories?all=1", { cache: "no-store" }),
      fetch("/api/products/stock", { cache: "no-store" }),
    ]);
    const pData = await pRes.json();
    const cData = await cRes.json();
    const sData = await sRes.json();
    setProducts(pData.products || []);
    setCategories(cData.categories || []);
    setStockLogs(sData.histories || []);
    if (cData.categories?.length && !formProd.categoryId) {
      setFormProd((prev) => ({ ...prev, categoryId: cData.categories[0].id }));
    }
  }, [search, formProd.categoryId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setNotice("");
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nama: formProd.nama,
        sku: formProd.sku,
        categoryId: formProd.categoryId,
        deskripsi: formProd.deskripsi,
        satuan: formProd.satuan,
        gambar: formProd.gambar,
        isNew: formProd.isNew,
        isFeatured: formProd.isFeatured,
        variants: [
          {
            namaVarian: formProd.namaVarian,
            sku: formProd.skuVarian || `${formProd.sku}.V1`,
            harga: Number(formProd.harga),
            hargaCoret: formProd.hargaCoret ? Number(formProd.hargaCoret) : null,
            stok: Number(formProd.stok),
            lowStockThreshold: Number(formProd.lowStockThreshold),
          },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal menambah produk.");
      return;
    }
    setNotice(`Produk ${data.product.nama} berhasil ditambahkan.`);
    setShowCreate(false);
    setFormProd((prev) => ({ ...prev, nama: "", sku: "", deskripsi: "", skuVarian: "" }));
    loadAll();
  }

  async function toggleProductStatus(p: AdminProduct) {
    const nextStatus = p.status === "AKTIF" ? "NONAKTIF" : "AKTIF";
    await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    setNotice(`Status produk ${p.nama} diubah menjadi ${nextStatus}.`);
    loadAll();
  }

  async function softDeleteProduct(p: AdminProduct) {
    const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      setNotice(data.message || "Produk berhasil diarsipkan.");
      loadAll();
    }
  }

  async function submitStockAdjust(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setNotice("");
    const res = await fetch("/api/products/stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variantId: stockForm.variantId,
        jenisPerubahan: stockForm.jenisPerubahan,
        jumlah: Number(stockForm.jumlah),
        stokBaru: Number(stockForm.jumlah),
        alasan: stockForm.alasan,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal memperbarui stok.");
      return;
    }
    setNotice("Stok berhasil diperbarui dan tercatat pada riwayat audit stok.");
    loadAll();
  }

  async function submitBulkCsv() {
    setErrorMsg("");
    setNotice("");
    const res = await fetch("/api/products/stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "bulk_csv", csvText }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal memproses impor massal.");
      return;
    }
    setNotice(data.message);
    loadAll();
  }

  async function createCategory(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nama: catForm.nama,
        parentId: catForm.parentId || null,
      }),
    });
    if (res.ok) {
      setCatForm({ nama: "", parentId: "" });
      setNotice("Kategori baru berhasil dibuat.");
      loadAll();
    }
  }

  const allVariants = products.flatMap((p) =>
    p.variants.map((v) => ({ ...v, productName: p.nama }))
  );

  return (
    <AdminShell
      title="MANAJEMEN PRODUK DAN STOK"
      subtitle="Kelola katalog kopi, varian, harga grosir, soft delete aman, riwayat stok, impor CSV, serta kategori."
    >
      {notice && (
        <div className="rounded-[10px] bg-[#e2f6d5] text-[#163300] px-4 py-3 text-[14px] font-medium">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-[10px] border border-[#cb272f] bg-[#ffffff] px-4 py-3 text-[14px] font-medium text-[#cb272f]">
          {errorMsg}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { id: "produk", label: "Daftar Produk dan Varian" },
          { id: "stok", label: "Riwayat Stok dan Impor CSV" },
          { id: "kategori", label: "Kategori dan Subkategori" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as "produk" | "stok" | "kategori")}
            className={`wise-btn text-[14px] py-2 px-5 ${
              tab === t.id ? "wise-btn-lime" : "wise-btn-fog"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "produk" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk atau SKU..."
              className="wise-input max-w-[360px]"
            />
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="wise-btn wise-btn-lime"
            >
              {showCreate ? "Tutup Formulir" : "Tambah Produk Kopi Baru"}
            </button>
          </div>

          {showCreate && (
            <form onSubmit={handleCreateProduct} className="wise-card p-6 space-y-4">
              <h2 className="text-[20px] font-bold text-[#0e0f0c]">
                Tambah Produk Baru
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    value={formProd.nama}
                    onChange={(e) => setFormProd({ ...formProd, nama: e.target.value })}
                    placeholder="Contoh: Arabika Flores Bajawa"
                    className="wise-input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    SKU Induk
                  </label>
                  <input
                    type="text"
                    value={formProd.sku}
                    onChange={(e) =>
                      setFormProd({ ...formProd, sku: e.target.value.toUpperCase() })
                    }
                    placeholder="KOP.ARB.FLR"
                    className="wise-input uppercase"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Kategori
                  </label>
                  <select
                    value={formProd.categoryId}
                    onChange={(e) =>
                      setFormProd({ ...formProd, categoryId: e.target.value })
                    }
                    className="wise-input"
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Foto Produk Demo
                  </label>
                  <select
                    value={formProd.gambar}
                    onChange={(e) => setFormProd({ ...formProd, gambar: e.target.value })}
                    className="wise-input"
                  >
                    {PHOTO_PRESETS.map((p) => (
                      <option key={p.path} value={p.path}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Satuan
                  </label>
                  <select
                    value={formProd.satuan}
                    onChange={(e) => setFormProd({ ...formProd, satuan: e.target.value })}
                    className="wise-input"
                  >
                    <option value="cup">cup</option>
                    <option value="botol">botol</option>
                    <option value="pcs">pcs</option>
                  </select>
                </div>
                <div className="flex items-end pb-2 text-[14px]">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={formProd.isNew}
                      onChange={(e) =>
                        setFormProd({ ...formProd, isNew: e.target.checked })
                      }
                    />
                    Tampilkan lencana Baru
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                  Deskripsi Produk
                </label>
                <textarea
                  rows={2}
                  value={formProd.deskripsi}
                  onChange={(e) =>
                    setFormProd({ ...formProd, deskripsi: e.target.value })
                  }
                  placeholder="Jelaskan profil rasa, asal biji, dan rekomendasi seduhan..."
                  className="wise-input"
                  required
                />
              </div>

              <div className="border-t border-[#0e0f0c]/10 pt-4 grid grid-cols-1 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Varian Pertama
                  </label>
                  <input
                    type="text"
                    value={formProd.namaVarian}
                    onChange={(e) =>
                      setFormProd({ ...formProd, namaVarian: e.target.value })
                    }
                    className="wise-input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    SKU Varian
                  </label>
                  <input
                    type="text"
                    value={formProd.skuVarian}
                    onChange={(e) =>
                      setFormProd({ ...formProd, skuVarian: e.target.value.toUpperCase() })
                    }
                    placeholder="KOP.ARB.FLR.250"
                    className="wise-input uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Harga (Rp)
                  </label>
                  <input
                    type="number"
                    value={formProd.harga}
                    onChange={(e) =>
                      setFormProd({ ...formProd, harga: Number(e.target.value) })
                    }
                    className="wise-input tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Stok Awal
                  </label>
                  <input
                    type="number"
                    value={formProd.stok}
                    onChange={(e) =>
                      setFormProd({ ...formProd, stok: Number(e.target.value) })
                    }
                    className="wise-input tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Batas Stok Tipis
                  </label>
                  <input
                    type="number"
                    value={formProd.lowStockThreshold}
                    onChange={(e) =>
                      setFormProd({
                        ...formProd,
                        lowStockThreshold: Number(e.target.value),
                      })
                    }
                    className="wise-input tabular-nums"
                  />
                </div>
              </div>

              <button type="submit" className="wise-btn wise-btn-forest">
                Simpan Produk ke Katalog
              </button>
            </form>
          )}

          <div className="wise-card overflow-x-auto">
            <table className="w-full text-left text-[14px] border-collapse tabular-nums">
              <thead>
                <tr className="bg-[#163300] text-[#ffffff]">
                  <th className="p-3.5 font-semibold">Produk</th>
                  <th className="p-3.5 font-semibold">Kategori</th>
                  <th className="p-3.5 font-semibold">Varian dan Stok</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0e0f0c]/10 bg-[#ffffff]">
                {products.map((p) => (
                  <tr key={p.id} className="align-top">
                    <td className="p-3.5">
                      <div className="flex items-start gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.gambar}
                          alt={p.nama}
                          className="w-16 h-12 rounded-[6px] object-cover bg-[#163300] shrink-0"
                        />
                        <div>
                          <div className="text-[15px] font-bold text-[#0e0f0c]">
                            {p.nama}
                          </div>
                          <div className="text-[12px] text-[#6a6c6a]">
                            SKU {p.sku} · Satuan {p.satuan}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">{p.category.nama}</td>
                    <td className="p-3.5 space-y-1.5">
                      {p.variants.map((v) => {
                        const avail = Math.max(0, v.stok - v.reservedStok);
                        const low = avail <= v.lowStockThreshold;
                        return (
                          <div
                            key={v.id}
                            className="flex items-center justify-between gap-3 text-[13px] border-b border-[#e8ebe6] pb-1 last:border-b-0"
                          >
                            <span>
                              {v.namaVarian} ({formatRupiah(v.harga)})
                            </span>
                            <span
                              className={
                                low ? "text-[#cb272f] font-semibold" : "text-[#6a6c6a]"
                              }
                            >
                              Stok {avail} (reservasi {v.reservedStok})
                            </span>
                          </div>
                        );
                      })}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-block px-2.5 py-1 text-[12px] font-semibold rounded-[6px] ${
                          p.status === "AKTIF"
                            ? "bg-[#e2f6d5] text-[#163300]"
                            : "bg-[#e8ebe6] text-[#6a6c6a]"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleProductStatus(p)}
                        className="wise-link text-[13px] cursor-pointer"
                      >
                        {p.status === "AKTIF" ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => softDeleteProduct(p)}
                        className="text-[#cb272f] font-semibold text-[13px] underline underline-offset-[3px] cursor-pointer"
                      >
                        Arsipkan
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "stok" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={submitStockAdjust} className="wise-card p-6 space-y-4">
              <h2 className="text-[19px] font-bold text-[#0e0f0c]">
                Penyesuaian Stok Manual
              </h2>
              <div>
                <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                  Pilih Varian Produk
                </label>
                <select
                  value={stockForm.variantId}
                  onChange={(e) =>
                    setStockForm({ ...stockForm, variantId: e.target.value })
                  }
                  className="wise-input"
                  required
                >
                  <option value="">Pilih varian...</option>
                  {allVariants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.productName} ({v.namaVarian}) · Stok {v.stok}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Jenis Mutasi
                  </label>
                  <select
                    value={stockForm.jenisPerubahan}
                    onChange={(e) =>
                      setStockForm({ ...stockForm, jenisPerubahan: e.target.value })
                    }
                    className="wise-input"
                  >
                    <option value="MASUK">Restock Masuk</option>
                    <option value="KELUAR">Pengurangan Keluar</option>
                    <option value="KOREKSI">Koreksi Stok Fisik</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                    Jumlah Unit
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={stockForm.jumlah}
                    onChange={(e) =>
                      setStockForm({ ...stockForm, jumlah: Number(e.target.value) })
                    }
                    className="wise-input tabular-nums"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                  Alasan Perubahan
                </label>
                <input
                  type="text"
                  value={stockForm.alasan}
                  onChange={(e) =>
                    setStockForm({ ...stockForm, alasan: e.target.value })
                  }
                  className="wise-input"
                  required
                />
              </div>
              <button type="submit" className="wise-btn wise-btn-forest">
                Catat Penyesuaian Stok
              </button>
            </form>

            <div className="wise-card p-6 space-y-4">
              <h2 className="text-[19px] font-bold text-[#0e0f0c]">
                Pembaruan Massal Harga dan Stok (CSV)
              </h2>
              <p className="text-[13px] text-[#6a6c6a]">
                Format baris: SKU,HARGA,STOK. Setiap perubahan otomatis dicatat pada riwayat stok.
              </p>
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="wise-input tabular-nums text-[13px]"
              />
              <button
                type="button"
                onClick={submitBulkCsv}
                className="wise-btn wise-btn-lime"
              >
                Jalankan Pembaruan Massal
              </button>
            </div>
          </div>

          <div className="wise-card p-6 space-y-4">
            <h2 className="text-[19px] font-bold text-[#0e0f0c]">
              Riwayat Mutasi Stok Terbaru
            </h2>
            <div className="overflow-x-auto bg-[#ffffff] rounded-[10px] border border-[#0e0f0c]/8">
              <table className="w-full text-left text-[13px] tabular-nums">
                <thead>
                  <tr className="border-b border-[#e8ebe6] text-[#6a6c6a]">
                    <th className="p-3 font-semibold">Waktu</th>
                    <th className="p-3 font-semibold">Produk dan Varian</th>
                    <th className="p-3 font-semibold">Jenis</th>
                    <th className="p-3 font-semibold">Jumlah</th>
                    <th className="p-3 font-semibold">Alasan</th>
                    <th className="p-3 font-semibold">Pelaksana</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8ebe6]">
                  {stockLogs.map((h) => (
                    <tr key={h.id}>
                      <td className="p-3 whitespace-nowrap">
                        {formatWaktuLengkap(h.waktu)}
                      </td>
                      <td className="p-3 font-medium text-[#0e0f0c]">
                        {h.variant.product.nama} ({h.variant.namaVarian})
                      </td>
                      <td className="p-3">{h.jenisPerubahan}</td>
                      <td className="p-3">{h.jumlah}</td>
                      <td className="p-3">{h.alasan}</td>
                      <td className="p-3">{h.admin?.nama || "Sistem"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "kategori" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={createCategory} className="lg:col-span-5 wise-card p-6 space-y-4">
            <h2 className="text-[19px] font-bold text-[#0e0f0c]">
              Tambah Kategori atau Subkategori
            </h2>
            <div>
              <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                Nama Kategori
              </label>
              <input
                type="text"
                value={catForm.nama}
                onChange={(e) => setCatForm({ ...catForm, nama: e.target.value })}
                placeholder="Contoh: Kopi Decaf Pilihan"
                className="wise-input"
                required
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                Induk Kategori (Opsional)
              </label>
              <select
                value={catForm.parentId}
                onChange={(e) => setCatForm({ ...catForm, parentId: e.target.value })}
                className="wise-input"
              >
                <option value="">Kategori Utama</option>
                {categories
                  .filter((c) => !c.parentId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      Induk: {c.nama}
                    </option>
                  ))}
              </select>
            </div>
            <button type="submit" className="wise-btn wise-btn-lime">
              Simpan Kategori
            </button>
          </form>

          <div className="lg:col-span-7 wise-card p-6 space-y-3">
            <h2 className="text-[19px] font-bold text-[#0e0f0c]">
              Daftar Kategori Aktif
            </h2>
            <div className="space-y-2.5">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="rounded-[10px] bg-[#ffffff] border border-[#0e0f0c]/8 p-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-semibold text-[#0e0f0c]">{c.nama}</div>
                    <div className="text-[12px] text-[#6a6c6a]">
                      {c.parent ? `Subkategori dari ${c.parent.nama}` : "Kategori Utama"} · Slug {c.slug}
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#e2f6d5] text-[#163300] text-[12px] font-semibold">
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
