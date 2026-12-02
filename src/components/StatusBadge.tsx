import { ORDER_STATUS_META, OrderStatusKey } from "@/lib/constants";

export function StatusBadge({ status }: { status: string }) {
  const meta = ORDER_STATUS_META[status as OrderStatusKey];
  const label = meta?.label || status;

  let styles = "bg-[#e8ebe6] text-[#454745]";

  if (
    status === "DITERIMA_SELESAI" ||
    status === "DITITIPKAN_KE_OUTLET" ||
    status === "PEMBAYARAN_DIKONFIRMASI"
  ) {
    styles = "bg-[#163300] text-[#9fe870]";
  } else if (status === "DIPROSES" || status === "DIKEMAS") {
    styles = "bg-[#e2f6d5] text-[#163300]";
  } else if (status === "MENUNGGU_PEMBAYARAN") {
    styles = "bg-[#9fe870] text-[#163300]";
  } else if (status === "RETUR_KOMPLAIN" || status === "REFUND_DIPROSES") {
    styles = "bg-[#cb272f]/12 text-[#cb272f]";
  } else {
    styles = "bg-[#e8ebe6] text-[#6a6c6a]";
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 text-[12px] font-semibold leading-none rounded-[6px] whitespace-nowrap ${styles}`}
    >
      {label}
    </span>
  );
}
