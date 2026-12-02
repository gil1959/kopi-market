import { prisma } from "./prisma";

export interface SystemConfig {
  biayaLayananMode: "FIXED" | "PERCENT";
  biayaLayananValue: number;
  paymentExpiryHours: number;
  activePaymentMethods: string[];
  formatFields: {
    namaPemesanWajib: boolean;
    outletTujuanWajib: boolean;
    catatanPesananWajib: boolean;
  };
  notificationTemplates: {
    orderBaru: string;
    pembayaranSukses: string;
    dititipkanOutlet: string;
    pesananSelesai: string;
  };
}

export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  biayaLayananMode: "FIXED",
  biayaLayananValue: 5000,
  paymentExpiryHours: 24,
  activePaymentMethods: [
    "QRIS",
    "VA_BCA",
    "VA_MANDIRI",
    "VA_BNI",
    "GOPAY",
    "OVO",
    "DANA",
    "SHOPEEPAY",
    "KARTU",
    "TRANSFER_MANUAL",
  ],
  formatFields: {
    namaPemesanWajib: true,
    outletTujuanWajib: true,
    catatanPesananWajib: true,
  },
  notificationTemplates: {
    orderBaru:
      "Pesanan {orderNumber} telah tercatat. Selesaikan pembayaran sebelum batas waktu berakhir agar stok tetap aman.",
    pembayaranSukses:
      "Pembayaran untuk pesanan {orderNumber} telah dikonfirmasi. Admin segera menyiapkan kopi pilihan Anda.",
    dititipkanOutlet:
      "Pesanan {orderNumber} atas nama {namaPemesan} telah dititipkan ke {outletTujuan}. Silakan ambil sesuai detail pesanan Anda.",
    pesananSelesai:
      "Pesanan {orderNumber} telah diterima dan selesai. Terima kasih telah menitip kopi bersama kami.",
  },
};

const CONFIG_KEY = "MAIN_CONFIG";

export async function getSystemConfig(): Promise<SystemConfig> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: CONFIG_KEY },
  });
  if (!row) {
    return DEFAULT_SYSTEM_CONFIG;
  }
  try {
    const parsed = JSON.parse(row.valueJson) as Partial<SystemConfig>;
    return {
      ...DEFAULT_SYSTEM_CONFIG,
      ...parsed,
      formatFields: {
        ...DEFAULT_SYSTEM_CONFIG.formatFields,
        ...(parsed.formatFields || {}),
      },
      notificationTemplates: {
        ...DEFAULT_SYSTEM_CONFIG.notificationTemplates,
        ...(parsed.notificationTemplates || {}),
      },
    };
  } catch {
    return DEFAULT_SYSTEM_CONFIG;
  }
}

export async function saveSystemConfig(config: Partial<SystemConfig>): Promise<SystemConfig> {
  const current = await getSystemConfig();
  const merged: SystemConfig = {
    ...current,
    ...config,
    formatFields: {
      ...current.formatFields,
      ...(config.formatFields || {}),
    },
    notificationTemplates: {
      ...current.notificationTemplates,
      ...(config.notificationTemplates || {}),
    },
  };

  await prisma.systemSetting.upsert({
    where: { key: CONFIG_KEY },
    update: { valueJson: JSON.stringify(merged) },
    create: { key: CONFIG_KEY, valueJson: JSON.stringify(merged) },
  });

  return merged;
}

export function calculateServiceFee(subtotal: number, config: SystemConfig): number {
  if (config.biayaLayananMode === "PERCENT") {
    return Math.round((subtotal * config.biayaLayananValue) / 100);
  }
  return Math.max(0, Math.round(config.biayaLayananValue));
}
