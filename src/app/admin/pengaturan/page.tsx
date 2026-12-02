"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { PAYMENT_METHODS } from "@/lib/constants";
import type { SystemConfig } from "@/lib/settings";

export default function AdminPengaturanPage() {
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setConfig(data.config));
  }, []);

  function toggleMethod(code: string) {
    if (!config) return;
    const exists = config.activePaymentMethods.includes(code);
    const next = exists
      ? config.activePaymentMethods.filter((c) => c !== code)
      : [...config.activePaymentMethods, code];
    setConfig({ ...config, activePaymentMethods: next });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    setNotice("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal menyimpan pengaturan sistem.");
        return;
      }
      setConfig(data.config);
      setNotice("Seluruh pengaturan sistem berhasil disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="PENGATURAN SISTEM"
      subtitle="Atur biaya layanan titip, batas waktu pembayaran, kanal pembayaran aktif, validasi format pemesanan, dan template notifikasi."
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

      {!config ? (
        <div className="wise-card p-10 text-center">Memuat pengaturan sistem...</div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <section className="wise-card p-6 space-y-4">
            <h2 className="text-[19px] font-bold text-[#0e0f0c]">
              Biaya Layanan Jasa Titip dan Batas Pembayaran
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                  Mode Biaya Layanan
                </label>
                <select
                  value={config.biayaLayananMode}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      biayaLayananMode: e.target.value as "FIXED" | "PERCENT",
                    })
                  }
                  className="wise-input"
                >
                  <option value="FIXED">Nominal Tetap (Rp)</option>
                  <option value="PERCENT">Persentase dari Subtotal (%)</option>
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                  Nilai Biaya Layanan ({config.biayaLayananMode === "FIXED" ? "Rp" : "%"})
                </label>
                <input
                  type="number"
                  min={0}
                  value={config.biayaLayananValue}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      biayaLayananValue: Number(e.target.value),
                    })
                  }
                  className="wise-input tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                  Batas Waktu Pembayaran (Jam)
                </label>
                <input
                  type="number"
                  min={1}
                  max={72}
                  value={config.paymentExpiryHours}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      paymentExpiryHours: Number(e.target.value),
                    })
                  }
                  className="wise-input tabular-nums"
                />
              </div>
            </div>
          </section>

          <section className="wise-card p-6 space-y-4">
            <h2 className="text-[19px] font-bold text-[#0e0f0c]">
              Metode Pembayaran Aktif
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[14px]">
              {PAYMENT_METHODS.map((m) => {
                const checked = config.activePaymentMethods.includes(m.code);
                return (
                  <label
                    key={m.code}
                    className={`flex items-start gap-2.5 p-3.5 rounded-[10px] border cursor-pointer transition-colors ${
                      checked
                        ? "bg-[#163300] text-[#ffffff] border-[#163300]"
                        : "bg-[#ffffff] text-[#0e0f0c] border-[#868685]/50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMethod(m.code)}
                      className="mt-1"
                    />
                    <div>
                      <div className="font-semibold">{m.label}</div>
                      <div
                        className={`text-[12px] ${
                          checked ? "text-[#9fe870]" : "text-[#6a6c6a]"
                        }`}
                      >
                        {m.group}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          <section className="wise-card p-6 space-y-4">
            <h2 className="text-[19px] font-bold text-[#0e0f0c]">
              Template Notifikasi Pesanan
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                  Template Pesanan Baru
                </label>
                <textarea
                  rows={2}
                  value={config.notificationTemplates.orderBaru}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      notificationTemplates: {
                        ...config.notificationTemplates,
                        orderBaru: e.target.value,
                      },
                    })
                  }
                  className="wise-input"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#0e0f0c] mb-1">
                  Template Status Dititipkan ke Outlet
                </label>
                <textarea
                  rows={2}
                  value={config.notificationTemplates.dititipkanOutlet}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      notificationTemplates: {
                        ...config.notificationTemplates,
                        dititipkanOutlet: e.target.value,
                      },
                    })
                  }
                  className="wise-input"
                />
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="wise-btn wise-btn-lime text-[16px] py-3 px-8"
          >
            {saving ? "Menyimpan..." : "Simpan Pengaturan Sistem"}
          </button>
        </form>
      )}
    </AdminShell>
  );
}
