export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const abs = Math.abs(safe);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return safe < 0 ? `Potongan Rp ${formatted}` : `Rp ${formatted}`;
}

const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function formatTanggal(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "Tanggal tidak tersedia";
  const day = date.getDate();
  const month = BULAN[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatWaktuLengkap(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "Waktu tidak tersedia";
  const day = date.getDate();
  const month = BULAN[date.getMonth()];
  const year = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hh}:${mm} WIB`;
}

export function sanitizeNoDash(input: string): string {
  return input.replace(/[\-\u2013\u2014]/g, " ").replace(/\s+/g, " ").trim();
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `JTK.${y}${m}${d}.${rand}`;
}

export function generateGatewayRef(method: string): string {
  const cleanMethod = method.replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `PAY.${cleanMethod}.${rand}`;
}
