"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import {
  ProductCardData,
  ProductEditorialCard,
} from "@/components/ProductEditorialCard";

interface CategoryItem {
  id: string;
  nama: string;
  slug: string;
  parentId: string | null;
}

export function CatalogClient({
  initialCategories,
}: {
  initialCategories: CategoryItem[];
}) {
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("semua");
  const [stock, setStock] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("0");
  const [sort, setSort] = useState("terbaru");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (category !== "semua") params.set("category", category);
    if (stock !== "all") params.set("stock", stock);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (Number(minRating) > 0) params.set("minRating", minRating);
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("pageSize", "9");

    try {
      const res = await fetch(`/api/products?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setProducts(data.products || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalItems(data.pagination?.total || 0);
    } finally {
      setLoading(false);
    }
  }, [search, category, stock, minPrice, maxPrice, minRating, sort, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  function resetFilters() {
    setSearch("");
    setCategory("semua");
    setStock("all");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("0");
    setSort("terbaru");
    setPage(1);
  }

  return (
    <div className="space-y-8">
      {/* Segmented Category Pill Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setCategory("semua");
            setPage(1);
          }}
          className={`wise-btn py-2 px-4 text-[14px] ${
            category === "semua" ? "wise-btn-lime" : "wise-btn-fog"
          }`}
        >
          Semua Kategori
        </button>
        {initialCategories
          .filter((c) => !c.parentId)
          .map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.slug);
                setPage(1);
              }}
              className={`wise-btn py-2 px-4 text-[14px] ${
                category === c.slug ? "wise-btn-lime" : "wise-btn-fog"
              }`}
            >
              {c.nama}
            </button>
          ))}
      </div>

      {/* Filter & Search Bar */}
      <section className="wise-card p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1.5">
              Cari Produk atau Kategori
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#6a6c6a] absolute left-4 top-1/2 -translate-y-1/2"
                strokeWidth={1.8}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Ketik nama kopi, varian, atau kategori..."
                className="wise-input pl-11"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1.5">
              Subkategori
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="wise-input"
            >
              <option value="semua">Semua Kategori</option>
              {initialCategories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.parentId ? `Subkategori: ${c.nama}` : c.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1.5">
              Status Stok
            </label>
            <select
              value={stock}
              onChange={(e) => {
                setStock(e.target.value);
                setPage(1);
              }}
              className="wise-input"
            >
              <option value="all">Semua Stok</option>
              <option value="tersedia">Tersedia</option>
              <option value="habis">Habis</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1.5">
              Urutkan
            </label>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="wise-input"
            >
              <option value="terbaru">Terbaru</option>
              <option value="terlaris">Terlaris</option>
              <option value="termurah">Harga Termurah</option>
              <option value="termahal">Harga Termahal</option>
              <option value="rating">Rating Tertinggi</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end pt-4 border-t border-[#0e0f0c]/10">
          <div className="lg:col-span-3">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1.5">
              Harga Minimum (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={10000}
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Contoh: 40000"
              className="wise-input tabular-nums"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1.5">
              Harga Maksimum (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={10000}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Contoh: 250000"
              className="wise-input tabular-nums"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1.5">
              Rating Minimum
            </label>
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
              className="wise-input"
            >
              <option value="0">Semua Rating</option>
              <option value="4">Rating 4 hingga 5</option>
              <option value="5">Rating 5 Sempurna</option>
            </select>
          </div>

          <div className="lg:col-span-3 flex items-center justify-between gap-3">
            <span className="text-[14px] font-medium text-[#6a6c6a] tabular-nums">
              {totalItems} produk
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="wise-btn wise-btn-outline text-[14px] py-2.5 px-5"
            >
              Atur Ulang
            </button>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="wise-card h-[380px]" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="wise-card p-12 text-center space-y-4">
          <h3 className="wise-heading text-[24px] text-[#0e0f0c]">
            Tidak Ada Produk yang Sesuai Filter
          </h3>
          <p className="text-[15px] text-[#6a6c6a]">
            Coba ubah kata kunci pencarian, kategori, atau rentang harga Anda.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="wise-btn wise-btn-lime"
          >
            Tampilkan Semua Produk
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductEditorialCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="wise-btn wise-btn-outline text-[14px] py-2 px-5"
          >
            Sebelumnya
          </button>
          <span className="text-[14px] font-medium text-[#454745] px-3 tabular-nums">
            Halaman {page} dari {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="wise-btn wise-btn-outline text-[14px] py-2 px-5"
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
