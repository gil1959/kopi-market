"use client";

import { OUTLET_SUGGESTIONS } from "@/lib/constants";

export interface FormatPemesananValue {
  namaPemesan: string;
  outletTujuan: string;
  catatanPesanan: string;
}

interface FormatPemesananFieldsProps {
  value: FormatPemesananValue;
  onChange: (next: FormatPemesananValue) => void;
  title?: string;
  required?: boolean;
  errorText?: string;
}

export function FormatPemesananFields({
  value,
  onChange,
  title = "Format Pemesanan Wajib (Pengganti Resi Ekspedisi)",
  required = true,
  errorText,
}: FormatPemesananFieldsProps) {
  return (
    <div className="wise-card p-6 space-y-5">
      <div>
        <h3 className="wise-heading text-[20px] text-[#0e0f0c]">{title}</h3>
        <p className="mt-1.5 text-[14px] leading-[1.5] text-[#6a6c6a]">
          Pesanan kopi kafe dititipkan langsung ke outlet tujuan Anda tanpa kurir ekspedisi. Pastikan ketiga data terisi lengkap agar pesanan tidak tertukar.
        </p>
      </div>

      {errorText && (
        <div
          role="alert"
          className="rounded-[8px] border border-[#cb272f] bg-[#ffffff] px-4 py-3 text-[14px] font-medium text-[#cb272f]"
        >
          {errorText}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
            Nama Pemesan {required ? "(Wajib)" : "(Opsional di tahap ini)"}
          </label>
          <input
            type="text"
            value={value.namaPemesan}
            onChange={(e) => onChange({ ...value, namaPemesan: e.target.value })}
            placeholder="Contoh: Budi Santoso"
            className="wise-input"
            required={required}
          />
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
            Outlet Tujuan {required ? "(Wajib)" : "(Opsional di tahap ini)"}
          </label>
          <input
            type="text"
            value={value.outletTujuan}
            onChange={(e) => onChange({ ...value, outletTujuan: e.target.value })}
            placeholder="Contoh: Kopi Kenangan Grand Indonesia, Jakarta Pusat"
            className="wise-input"
            required={required}
          />
          <div className="mt-2.5 flex flex-wrap gap-2">
            {OUTLET_SUGGESTIONS.slice(0, 4).map((outlet) => (
              <button
                key={outlet}
                type="button"
                onClick={() => onChange({ ...value, outletTujuan: outlet })}
                className={`text-[12px] font-semibold px-3 py-1.5 rounded-[6px] cursor-pointer transition-colors ${
                  value.outletTujuan === outlet
                    ? "bg-[#163300] text-[#9fe870]"
                    : "bg-[#ffffff] text-[#163300] border border-[#163300]/20 hover:bg-[#e2f6d5]"
                }`}
              >
                {outlet}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#0e0f0c] mb-1.5">
            Detail Pesanan dengan Ukuran Jelas {required ? "(Wajib)" : "(Opsional di tahap ini)"}
          </label>
          <textarea
            rows={2}
            value={value.catatanPesanan}
            onChange={(e) => onChange({ ...value, catatanPesanan: e.target.value })}
            placeholder="Contoh: Kopi Kenangan Mantan Regular Dingin 2 cup, sedikit gula sedikit es"
            className="wise-input resize-y"
            required={required}
          />
        </div>
      </div>
    </div>
  );
}
