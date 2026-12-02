export const ORDER_STATUS = {
  MENUNGGU_PEMBAYARAN: "MENUNGGU_PEMBAYARAN",
  PEMBAYARAN_DIKONFIRMASI: "PEMBAYARAN_DIKONFIRMASI",
  DIPROSES: "DIPROSES",
  DIKEMAS: "DIKEMAS",
  DITITIPKAN_KE_OUTLET: "DITITIPKAN_KE_OUTLET",
  DITERIMA_SELESAI: "DITERIMA_SELESAI",
  DIBATALKAN: "DIBATALKAN",
  KEDALUWARSA: "KEDALUWARSA",
  RETUR_KOMPLAIN: "RETUR_KOMPLAIN",
  REFUND_DIPROSES: "REFUND_DIPROSES",
  REFUND_SELESAI: "REFUND_SELESAI",
} as const;

export type OrderStatusKey = keyof typeof ORDER_STATUS;

export interface OrderStatusMeta {
  key: OrderStatusKey;
  label: string;
  shortLabel: string;
  description: string;
  tone: "ink" | "ember" | "outline" | "muted";
  stepIndex: number;
}

export const ORDER_STATUS_META: Record<OrderStatusKey, OrderStatusMeta> = {
  MENUNGGU_PEMBAYARAN: {
    key: "MENUNGGU_PEMBAYARAN",
    label: "Menunggu Pembayaran",
    shortLabel: "Menunggu Bayar",
    description: "Pesanan telah tercatat dan stok direservasi sambil menunggu pembayaran Anda.",
    tone: "ember",
    stepIndex: 1,
  },
  PEMBAYARAN_DIKONFIRMASI: {
    key: "PEMBAYARAN_DIKONFIRMASI",
    label: "Pembayaran Dikonfirmasi",
    shortLabel: "Lunas",
    description: "Pembayaran telah diterima dan stok dikonfirmasi untuk pesanan Anda.",
    tone: "ink",
    stepIndex: 2,
  },
  DIPROSES: {
    key: "DIPROSES",
    label: "Diproses",
    shortLabel: "Diproses",
    description: "Admin sedang menyiapkan serta membelikan pesanan kopi Anda.",
    tone: "outline",
    stepIndex: 3,
  },
  DIKEMAS: {
    key: "DIKEMAS",
    label: "Dikemas",
    shortLabel: "Dikemas",
    description: "Pesanan telah selesai dikemas sesuai detail ukuran dan siap dititipkan.",
    tone: "outline",
    stepIndex: 4,
  },
  DITITIPKAN_KE_OUTLET: {
    key: "DITITIPKAN_KE_OUTLET",
    label: "Dititipkan ke Outlet",
    shortLabel: "Di Outlet",
    description: "Pesanan telah diserahkan ke outlet tujuan sesuai format pemesanan Anda.",
    tone: "ink",
    stepIndex: 5,
  },
  DITERIMA_SELESAI: {
    key: "DITERIMA_SELESAI",
    label: "Diterima dan Selesai",
    shortLabel: "Selesai",
    description: "Pesanan telah diterima dengan baik dan transaksi dinyatakan selesai.",
    tone: "ink",
    stepIndex: 6,
  },
  DIBATALKAN: {
    key: "DIBATALKAN",
    label: "Dibatalkan",
    shortLabel: "Dibatalkan",
    description: "Pesanan dibatalkan dengan alasan tercatat pada riwayat audit.",
    tone: "muted",
    stepIndex: 0,
  },
  KEDALUWARSA: {
    key: "KEDALUWARSA",
    label: "Kedaluwarsa",
    shortLabel: "Kedaluwarsa",
    description: "Batas waktu pembayaran berakhir sehingga stok reservasi telah dilepas kembali.",
    tone: "muted",
    stepIndex: 0,
  },
  RETUR_KOMPLAIN: {
    key: "RETUR_KOMPLAIN",
    label: "Retur dan Komplain",
    shortLabel: "Komplain",
    description: "Pelanggan mengajukan keluhan atau retur untuk ditinjau oleh admin.",
    tone: "ember",
    stepIndex: 7,
  },
  REFUND_DIPROSES: {
    key: "REFUND_DIPROSES",
    label: "Refund Diproses",
    shortLabel: "Refund Proses",
    description: "Admin sedang memproses pengembalian dana ke rekening atau dompet pelanggan.",
    tone: "ember",
    stepIndex: 8,
  },
  REFUND_SELESAI: {
    key: "REFUND_SELESAI",
    label: "Refund Selesai",
    shortLabel: "Refund Selesai",
    description: "Dana pengembalian telah dikirim dan transaksi refund dinyatakan tuntas.",
    tone: "muted",
    stepIndex: 9,
  },
};

export const ORDER_STATUS_LIST: OrderStatusKey[] = [
  "MENUNGGU_PEMBAYARAN",
  "PEMBAYARAN_DIKONFIRMASI",
  "DIPROSES",
  "DIKEMAS",
  "DITITIPKAN_KE_OUTLET",
  "DITERIMA_SELESAI",
  "DIBATALKAN",
  "KEDALUWARSA",
  "RETUR_KOMPLAIN",
  "REFUND_DIPROSES",
  "REFUND_SELESAI",
];

export const LINEAR_ORDER_FLOW: OrderStatusKey[] = [
  "MENUNGGU_PEMBAYARAN",
  "PEMBAYARAN_DIKONFIRMASI",
  "DIPROSES",
  "DIKEMAS",
  "DITITIPKAN_KE_OUTLET",
  "DITERIMA_SELESAI",
];

export const ALLOWED_ADMIN_TRANSITIONS: Record<OrderStatusKey, OrderStatusKey[]> = {
  MENUNGGU_PEMBAYARAN: ["PEMBAYARAN_DIKONFIRMASI", "DIBATALKAN", "KEDALUWARSA"],
  PEMBAYARAN_DIKONFIRMASI: ["DIPROSES", "DIBATALKAN"],
  DIPROSES: ["DIKEMAS", "DIBATALKAN"],
  DIKEMAS: ["DITITIPKAN_KE_OUTLET", "DIBATALKAN"],
  DITITIPKAN_KE_OUTLET: ["DITERIMA_SELESAI", "DIBATALKAN"],
  DITERIMA_SELESAI: ["RETUR_KOMPLAIN"],
  DIBATALKAN: ["REFUND_DIPROSES"],
  KEDALUWARSA: [],
  RETUR_KOMPLAIN: ["REFUND_DIPROSES", "DITERIMA_SELESAI"],
  REFUND_DIPROSES: ["REFUND_SELESAI"],
  REFUND_SELESAI: [],
};

export const PAYMENT_METHODS = [
  {
    code: "QRIS",
    label: "QRIS Instan",
    group: "Kode QR",
    description: "Pindai kode QR dari seluruh aplikasi perbankan dan dompet digital",
    accountNumber: "QRIS.TITIPKOPI.8801",
  },
  {
    code: "VA_BCA",
    label: "Virtual Account BCA",
    group: "Transfer Bank",
    description: "Verifikasi otomatis melalui nomor virtual account BCA",
    accountNumber: "8801202600192831",
  },
  {
    code: "VA_MANDIRI",
    label: "Virtual Account Mandiri",
    group: "Transfer Bank",
    description: "Pembayaran melalui Livin atau ATM Bank Mandiri",
    accountNumber: "8902202600441120",
  },
  {
    code: "VA_BNI",
    label: "Virtual Account BNI",
    group: "Transfer Bank",
    description: "Pembayaran otomatis melalui virtual account Bank BNI",
    accountNumber: "8277202600981104",
  },
  {
    code: "GOPAY",
    label: "GoPay",
    group: "Dompet Digital",
    description: "Konfirmasi instan menggunakan saldo GoPay",
    accountNumber: "GOPAY.TITIPKOPI.ID",
  },
  {
    code: "OVO",
    label: "OVO",
    group: "Dompet Digital",
    description: "Pembayaran cepat memakai nomor ponsel terdaftar OVO",
    accountNumber: "OVO.TITIPKOPI.ID",
  },
  {
    code: "DANA",
    label: "DANA",
    group: "Dompet Digital",
    description: "Pembayaran langsung melalui aplikasi DANA",
    accountNumber: "DANA.TITIPKOPI.ID",
  },
  {
    code: "SHOPEEPAY",
    label: "ShopeePay",
    group: "Dompet Digital",
    description: "Konfirmasi otomatis menggunakan saldo ShopeePay",
    accountNumber: "SPAY.TITIPKOPI.ID",
  },
  {
    code: "KARTU",
    label: "Kartu Kredit dan Debit",
    group: "Kartu",
    description: "Visa, Mastercard, dan JCB dengan otorisasi tiga dimensi",
    accountNumber: "CARD.GATEWAY.DEMO",
  },
  {
    code: "TRANSFER_MANUAL",
    label: "Transfer Manual ke Admin",
    group: "Manual",
    description: "Transfer langsung ke rekening BCA 5270991188 atas nama Titip Kopi Nusantara untuk dikonfirmasi admin",
    accountNumber: "5270991188",
  },
] as const;

export const OUTLET_SUGGESTIONS = [
  "Kopi Kenangan Grand Indonesia, Jakarta Pusat",
  "Fore Coffee Senopati, Jakarta Selatan",
  "Tomoro Coffee Sudirman, Jakarta Pusat",
  "Toko Kopi Tuku Cipete, Jakarta Selatan",
  "Starbucks Plaza Indonesia, Jakarta Pusat",
  "Janji Jiwa Kuningan City, Jakarta Selatan",
];

export const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN_PRODUK", "ADMIN_PESANAN"] as const;

export type AdminPermission =
  | "dashboard"
  | "products"
  | "orders"
  | "users"
  | "vouchers"
  | "reviews"
  | "reports"
  | "settings";

export const ROLE_PERMISSIONS: Record<string, AdminPermission[]> = {
  SUPER_ADMIN: [
    "dashboard",
    "products",
    "orders",
    "users",
    "vouchers",
    "reviews",
    "reports",
    "settings",
  ],
  ADMIN_PRODUK: ["dashboard", "products", "vouchers", "reports"],
  ADMIN_PESANAN: ["dashboard", "orders", "reviews", "reports"],
  CUSTOMER: [],
};

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN_PRODUK: "Admin Produk",
  ADMIN_PESANAN: "Admin Pesanan",
  CUSTOMER: "Pelanggan",
};

export function hasAdminPermission(role: string, permission: AdminPermission): boolean {
  const perms = ROLE_PERMISSIONS[role] ?? [];
  return perms.includes(permission);
}

export function isAdminRole(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN_PRODUK" || role === "ADMIN_PESANAN";
}
