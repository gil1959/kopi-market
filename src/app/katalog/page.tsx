import { prisma } from "@/lib/prisma";
import { EditorialHeader } from "@/components/EditorialHeader";
import { EditorialFooter } from "@/components/EditorialFooter";
import { CatalogClient } from "@/components/CatalogClient";

export const dynamic = "force-dynamic";

export default async function KatalogPage() {
  const categories = await prisma.category.findMany({
    where: { status: "AKTIF" },
    orderBy: [{ parentId: "asc" }, { nama: "asc" }],
  });

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#454745]">
      <EditorialHeader />
      <main className="mx-auto max-w-[1200px] px-5 md:px-6 pt-10 space-y-8">
        <div className="wise-dark-card p-7 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <h1 className="wise-display text-[38px] md:text-[58px] text-[#9fe870]">
            MENU KOPI KAFE
          </h1>
          <p className="text-[16px] leading-[1.5] max-w-[44ch] text-[#ffffff]/90">
            Pilih menu favorit dari Kopi Kenangan, Fore Coffee, Tomoro, Tuku, Janji Jiwa, hingga Starbucks untuk dititipkan langsung ke outlet tujuan Anda.
          </p>
        </div>

        <CatalogClient initialCategories={categories} />
      </main>
      <EditorialFooter />
    </div>
  );
}
