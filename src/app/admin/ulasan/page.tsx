"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { formatTanggal } from "@/lib/format";

interface AdminReviewRow {
  id: string;
  rating: number;
  komentar: string;
  balasanAdmin: string | null;
  status: string;
  createdAt: string;
  user: { nama: string; email: string };
  product: { nama: string };
  order: { orderNumber: string };
}

export default function AdminUlasanPage() {
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/reviews?admin=1", { cache: "no-store" });
    const data = await res.json();
    setReviews(data.reviews || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveReply(id: string) {
    const balasanAdmin = replyDrafts[id] || "";
    const res = await fetch(`/api/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ balasanAdmin }),
    });
    if (res.ok) {
      setNotice("Balasan admin berhasil disimpan.");
      load();
    }
  }

  async function toggleVisibility(r: AdminReviewRow) {
    const nextStatus = r.status === "TAMPIL" ? "SEMBUNYI" : "TAMPIL";
    await fetch(`/api/reviews/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    setNotice(`Status ulasan diubah menjadi ${nextStatus}.`);
    load();
  }

  return (
    <AdminShell
      title="MODERASI ULASAN PRODUK"
      subtitle="Tanggapi ulasan pelanggan secara resmi atau sembunyikan ulasan yang melanggar ketentuan."
    >
      {notice && (
        <div className="rounded-[10px] bg-[#e2f6d5] text-[#163300] px-4 py-3 text-[14px] font-medium">
          {notice}
        </div>
      )}

      <div className="space-y-4">
        {reviews.map((r) => (
          <article key={r.id} className="wise-card p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0e0f0c]/10 pb-3">
              <div>
                <div className="text-[18px] font-bold text-[#0e0f0c]">
                  {r.product.nama}
                </div>
                <div className="text-[13px] text-[#6a6c6a] tabular-nums">
                  {r.user.nama} · Pesanan {r.order.orderNumber} ·{" "}
                  {formatTanggal(r.createdAt)} · Rating {r.rating} / 5
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-2.5 py-1 text-[12px] font-semibold rounded-[6px] ${
                    r.status === "TAMPIL"
                      ? "bg-[#163300] text-[#9fe870]"
                      : "bg-[#cb272f]/12 text-[#cb272f]"
                  }`}
                >
                  {r.status}
                </span>
                <button
                  type="button"
                  onClick={() => toggleVisibility(r)}
                  className="wise-link text-[13px] cursor-pointer"
                >
                  {r.status === "TAMPIL" ? "Sembunyikan" : "Tampilkan"}
                </button>
              </div>
            </div>

            <p className="prose-wise text-[15px] text-[#0e0f0c]">
              &ldquo;{r.komentar}&rdquo;
            </p>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <input
                type="text"
                value={replyDrafts[r.id] ?? r.balasanAdmin ?? ""}
                onChange={(e) =>
                  setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                }
                placeholder="Tulis balasan resmi pengelola..."
                className="wise-input"
              />
              <button
                type="button"
                onClick={() => saveReply(r.id)}
                className="wise-btn wise-btn-forest text-[14px] shrink-0"
              >
                Simpan Balasan
              </button>
            </div>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
